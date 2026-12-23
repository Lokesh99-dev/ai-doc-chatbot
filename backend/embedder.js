import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = "gemini-embedding-001";

export async function embedTexts(texts, taskType = "RETRIEVAL_DOCUMENT") {
  const vectors = [];
  for (let i = 0; i < texts.length; i += 50) {
    const batch = texts.slice(i, i + 50);
    const res = await ai.models.embedContent({
      model: MODEL,
      contents: batch,
      config: { taskType },
    });
    vectors.push(...res.embeddings.map((e) => e.values));
  }
  return vectors;
}