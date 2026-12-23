import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = "gemini-3.5-flash-lite";

const SYSTEM_PROMPT = `You answer questions using ONLY the numbered context passages provided.
- If the answer is not in the context, say: "I could not find this in the document."
- Do not use outside knowledge.
- Keep answers short and clear.
- Mention the passage numbers you used, like [1] or [2].`;

function buildPrompt(question, chunks) {
  const context = chunks.map((c, i) => `[${i + 1}] ${c.text}`).join("\n\n");
  return `Context:\n${context}\n\nQuestion: ${question}`;
}

export async function generateAnswer(question, chunks) {
  const res = await ai.models.generateContent({
    model: MODEL,
    contents: buildPrompt(question, chunks),
    config: { systemInstruction: SYSTEM_PROMPT, temperature: 0.2 },
  });
  return res.text;
}

export async function* streamAnswer(question, chunks) {
  const stream = await ai.models.generateContentStream({
    model: MODEL,
    contents: buildPrompt(question, chunks),
    config: { systemInstruction: SYSTEM_PROMPT, temperature: 0.2 },
  });
  for await (const part of stream) {
    if (part.text) yield part.text;
  }
}