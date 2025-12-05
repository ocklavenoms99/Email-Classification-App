import * as FileSystem from "expo-file-system";
import Constants from "expo-constants";
import { aiPredict } from "../api/authApi";

const OPENAI_API_KEY = Constants.expoConfig?.extra?.OPENAI_API_KEY || Constants.manifest2?.extra?.OPENAI_API_KEY;

async function readImageAsBase64(uri) {
	if (!uri) return null;
	try {
		const base64 = await FileSystem.readAsStringAsync(uri, {
			encoding: FileSystem.EncodingType.Base64,
		});
		return `data:image/jpeg;base64,${base64}`;
	} catch (e) {
		return null;
	}
}

export async function analyzeImageForEmail(imageUri) {
	if (!OPENAI_API_KEY) {
		throw new Error("Missing OPENAI_API_KEY in app.json extra");
	}

	const dataUrl = await readImageAsBase64(imageUri);
	if (!dataUrl) {
		throw new Error("Failed to read image");
	}

	const systemPrompt =
		"You are an assistant that inspects an image to determine if it contains an email (like a screenshot or photo of an email message). If a message is present, classify it as SAFE or FRAUD based on phishing indicators. Respond strictly in JSON.";

	const userPrompt =
		"Analyze the image. Return JSON with fields: containsEmail (boolean), classification (SAFE|FRAUD|null), reason (string). If no email present, set containsEmail=false and classification=null.";

	const body = {
		model: "gpt-4o-mini",
		messages: [
			{ role: "system", content: systemPrompt },
			{
				role: "user",
				content: [
					{ type: "text", text: userPrompt },
					{ type: "image_url", image_url: { url: dataUrl } },
				],
			},
		],
		temperature: 0,
	};

	const res = await fetch("https://api.openai.com/v1/chat/completions", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${OPENAI_API_KEY}`,
		},
		body: JSON.stringify(body),
	});

	if (!res.ok) {
		const text = await res.text();
		throw new Error(`OpenAI error: ${res.status} ${text}`);
	}

	const json = await res.json();
	const content = json?.choices?.[0]?.message?.content || "{}";
	let parsed;
	try {
		parsed = JSON.parse(content);
	} catch (_) {
		parsed = { containsEmail: false, classification: null, reason: "Unparseable response" };
	}

	return {
		containsEmail: Boolean(parsed?.containsEmail),
		classification: parsed?.classification === "FRAUD" ? "FRAUD" : parsed?.classification === "SAFE" ? "SAFE" : null,
		reason: typeof parsed?.reason === "string" ? parsed.reason : "",
	};
}

async function ocrImageToText(imageUri) {
	if (!OPENAI_API_KEY) {
		throw new Error("Missing OPENAI_API_KEY in app.json extra");
	}
	const dataUrl = await readImageAsBase64(imageUri);
	if (!dataUrl) throw new Error("Failed to read image");

	const body = {
		model: "gpt-4o-mini",
		messages: [
			{ role: "system", content: "Extract all readable text from the image. Return ONLY the text with line breaks preserved. Do not add commentary." },
			{
				role: "user",
				content: [
					{ type: "text", text: "OCR this image and return only the text content." },
					{ type: "image_url", image_url: { url: dataUrl } },
				],
			},
		],
		temperature: 0,
	};

	const res = await fetch("https://api.openai.com/v1/chat/completions", {
		method: "POST",
		headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_API_KEY}` },
		body: JSON.stringify(body),
	});
	if (!res.ok) throw new Error(`OpenAI OCR error: ${res.status} ${await res.text()}`);
	const json = await res.json();
	return String(json?.choices?.[0]?.message?.content || "").trim();
}

async function classifyEmailText(text) {
	if (!OPENAI_API_KEY) {
		throw new Error("Missing OPENAI_API_KEY in app.json extra");
	}
	const system = "You classify email text as SAFE or FRAUD based on phishing indicators. Respond strictly in JSON with keys: classification (SAFE|FRAUD), reason (string).";
	const body = {
		model: "gpt-4o-mini",
		messages: [
			{ role: "system", content: system },
			{ role: "user", content: [{ type: "text", text: `Classify the following email text. Return JSON only.\n\n${text}` }] },
		],
		temperature: 0,
	};
	const res = await fetch("https://api.openai.com/v1/chat/completions", {
		method: "POST",
		headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_API_KEY}` },
		body: JSON.stringify(body),
	});
	if (!res.ok) throw new Error(`OpenAI classify error: ${res.status} ${await res.text()}`);
	const json = await res.json();
	let parsed;
	try {
		parsed = JSON.parse(json?.choices?.[0]?.message?.content || "{}");
	} catch (_) {
		parsed = { classification: null, reason: "" };
	}
	return {
		classification: parsed?.classification === "FRAUD" ? "FRAUD" : parsed?.classification === "SAFE" ? "SAFE" : null,
		reason: typeof parsed?.reason === "string" ? parsed.reason : "",
	};
}

async function checkTextContainsEmail(text) {
    if (!OPENAI_API_KEY) {
        throw new Error("Missing OPENAI_API_KEY in app.json extra");
    }
    const system = "Determine whether the provided text is an email message or contains a substantial portion of an email. Respond strictly in JSON with keys: containsEmail (boolean), reason (string).";
    const body = {
        model: "gpt-4o-mini",
        messages: [
            { role: "system", content: system },
            { role: "user", content: [{ type: "text", text: `Does this text contain an email or is it an email? Return JSON only.\n\n${text}` }] },
        ],
        temperature: 0,
    };
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_API_KEY}` },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`OpenAI contains-email error: ${res.status} ${await res.text()}`);
    const json = await res.json();
    let parsed;
    try {
        parsed = JSON.parse(json?.choices?.[0]?.message?.content || "{}");
	} catch (_) {
		parsed = { containsEmail: false, reason: "" };
    }
    return { containsEmail: Boolean(parsed.containsEmail), reason: typeof parsed.reason === "string" ? parsed.reason : "" };
}

export async function analyzeImageThreeStep(imageUri) {
    const text = await ocrImageToText(imageUri);
    const containsResult = await checkTextContainsEmail(text || "");
    let classification = null;
    let reason = containsResult.reason;
    let probability = null;
    if (containsResult.containsEmail) {
        try {
            const backend = await aiPredict(text || "");
            classification = backend?.label === "FRAUD" ? "FRAUD" : backend?.label === "SAFE" ? "SAFE" : null;
            probability = typeof backend?.probability === "number" ? backend.probability : null;
            reason = probability != null ? `Model confidence: ${probability}%` : reason;
        } catch (_) {
            const cls = await classifyEmailText(text || "");
            classification = cls.classification;
            reason = cls.reason;
        }
    }
    return {
        containsEmail: containsResult.containsEmail,
        classification,
        reason,
        probability,
        text,
    };
}


