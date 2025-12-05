import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as tf from "@tensorflow/tfjs";
import natural from "natural";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_DIR = process.env.MODEL_DIR || path.resolve(__dirname, "..", "model");
const WORD_INDEX_PATH = process.env.WORD_INDEX_PATH || path.resolve(__dirname, "..", "data", "wordIndex.json");
const MAX_LEN = Number(process.env.MAX_LEN || 100);
const THRESHOLD = Number(process.env.THRESHOLD || 50); // percent

let loadedModel = null;
let wordIndex = null;
const tokenizer = new natural.WordTokenizer();

export function encodeText(text) {
  const cleaned = String(text || "")
    .toLowerCase()
    .replace(/[^a-zA-Z0-9 ]/g, " ");
  const tokens = tokenizer.tokenize(cleaned);
  const encoded = tokens.map((w) => (wordIndex && wordIndex[w] ? wordIndex[w] : 0));
  if (encoded.length > MAX_LEN) return encoded.slice(0, MAX_LEN);
  while (encoded.length < MAX_LEN) encoded.push(0);
  return encoded;
}

export async function loadModelOnce() {
  if (loadedModel && wordIndex) return loadedModel;
  // Ensure CPU backend in Node
  if (tf.getBackend() !== "cpu") {
    await tf.setBackend("cpu");
  }
  await tf.ready();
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

export async function predictSingle(text) {
  const model = await loadModelOnce();
  const encoded = encodeText(text);
  const input = tf.tensor2d([encoded], [1, MAX_LEN], "int32");
  const predTensor = model.predict(input);
  const prob = (await predTensor.data())[0] * 100; // percent
  tf.dispose([input, predTensor]);
  const label = prob < THRESHOLD ? "SAFE" : "FRAUD";
  return { probability: Number(prob.toFixed(2)), label };
}

export async function predictBatch(texts) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  const model = await loadModelOnce();
  const encodedBatch = texts.map(encodeText);
  const input = tf.tensor2d(encodedBatch, [encodedBatch.length, MAX_LEN], "int32");
  const predTensor = model.predict(input);
  const probs = Array.from(await predTensor.data()).map((p) => p * 100);
  tf.dispose([input, predTensor]);
  return probs.map((prob) => ({
    probability: Number(prob.toFixed(2)),
    label: prob < THRESHOLD ? "SAFE" : "FRAUD",
  }));
}


