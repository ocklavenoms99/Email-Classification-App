  import express from "express";
  import cors from "cors";
  import dotenv from "dotenv";
  import connectDB from "./config/db.js";
  import userRoutes from "./routes/users.js";
import emailRoutes from "./routes/emails.js";
import notificationRoutes from "./routes/notifications.js";
import fs from "fs";
import path from "path";
import * as tf from "@tensorflow/tfjs";
import natural from "natural";
import { fileURLToPath } from "url";

dotenv.config();
connectDB();

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use("/users", userRoutes);
app.use("/emails", emailRoutes);
app.use("/notifications", notificationRoutes);


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MODEL_DIR = process.env.MODEL_DIR || path.resolve(__dirname, "model");
const WORD_INDEX_PATH = process.env.WORD_INDEX_PATH || path.resolve(__dirname, "data", "wordIndex.json");
const MAX_LEN = Number(process.env.MAX_LEN || 100);
const THRESHOLD = Number(process.env.THRESHOLD || 50);

let loadedModel = null;
let wordIndex = null;
const tokenizer = new natural.WordTokenizer();

function encodeText(text) {
  const cleaned = String(text || "")
    .toLowerCase()
    .replace(/[^a-zA-Z0-9 ]/g, " ");
  const tokens = tokenizer.tokenize(cleaned);
  const encoded = tokens.map((w) => (wordIndex[w] ? wordIndex[w] : 0));
  if (encoded.length > MAX_LEN) return encoded.slice(0, MAX_LEN);
  while (encoded.length < MAX_LEN) encoded.push(0);
  return encoded;
}

async function loadModelOnce() {
  if (loadedModel && wordIndex) return loadedModel;
  // Load word index
  if (!wordIndex) {
    wordIndex = JSON.parse(fs.readFileSync(WORD_INDEX_PATH, "utf8"));
  }
  if (!loadedModel) {
    const modelJsonPath = path.join(MODEL_DIR, "model.json");
    const weightsPath = path.join(MODEL_DIR, "weights.bin");
    const modelJson = JSON.parse(fs.readFileSync(modelJsonPath));
    const weightData = fs.readFileSync(weightsPath);
    loadedModel = await tf.loadLayersModel(
      tf.io.fromMemory({
        modelTopology: modelJson.modelTopology ?? modelJson,
        weightSpecs: modelJson.weightsManifest?.[0]?.weights ?? [],
        weightData,
      })
    );
  }
  return loadedModel;
}

app.post("/ai/predict", async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Missing 'text' in body" });
    }
    const model = await loadModelOnce();
    const encoded = encodeText(text);
    const input = tf.tensor2d([encoded], [1, MAX_LEN], "int32");
    const predTensor = model.predict(input);
    const prob = (await predTensor.data())[0] * 100; // percent
    tf.dispose([input, predTensor]);
    const label = prob < THRESHOLD ? "SAFE" : "FRAUD";
    return res.json({ probability: Number(prob.toFixed(2)), label });
  } catch (err) {
    return res.status(500).json({ error: "Prediction failed" });
  }
});

app.post("/ai/predict-batch", async (req, res) => {
  try {
    const { texts } = req.body || {};
    if (!Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({ error: "'texts' must be a non-empty array" });
    }
    const model = await loadModelOnce();
    const encodedBatch = texts.map(encodeText);
    const input = tf.tensor2d(encodedBatch, [encodedBatch.length, MAX_LEN], "int32");
    const predTensor = model.predict(input);
    const probs = Array.from(await predTensor.data()).map((p) => p * 100);
    tf.dispose([input, predTensor]);
    const results = probs.map((prob) => ({
      probability: Number(prob.toFixed(2)),
      label: prob < THRESHOLD ? "SAFE" : "FRAUD",
    }));
    return res.json({ results });
  } catch (err) {
    return res.status(500).json({ error: "Batch prediction failed" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
});
