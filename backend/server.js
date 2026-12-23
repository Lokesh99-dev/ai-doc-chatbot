import express from "express";
import multer from "multer";
import cors from "cors";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { chunkText } from "./chunker.js";
import { embedTexts } from "./embedder.js";
import { addChunks, search, clearStore, isEmpty } from "./vectorStore.js";
import { generateAnswer, streamAnswer } from "./generator.js";
const app = express();
app.use(cors());

const upload = multer({ storage: multer.memoryStorage() });

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const data = await pdf(req.file.buffer);
    const chunks = chunkText(data.text);
    const vectors = await embedTexts(chunks);
    clearStore();
    addChunks(chunks, vectors);
    res.json({
      pages: data.numpages,
      totalChunks: chunks.length,
      vectorSize: vectors[0].length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/search", async (req, res) => {
  try {
    const q = req.query.q;
    if (!q) return res.status(400).json({ error: "Missing q" });
    const [queryVector] = await embedTexts([q], "RETRIEVAL_QUERY");
    res.json(search(queryVector, 3));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});
app.get("/ask", async (req, res) => {
  try {
    const q = req.query.q;
    if (!q) return res.status(400).json({ error: "Missing q" });
    if (isEmpty()) return res.status(400).json({ error: "Upload a PDF first" });

    const [queryVector] = await embedTexts([q], "RETRIEVAL_QUERY");
    const sources = search(queryVector, 3);
    const answer = await generateAnswer(q, sources);

    res.json({ answer, sources });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});
app.get("/ask-stream", async (req, res) => {
  const q = req.query.q;
  if (!q) return res.status(400).json({ error: "Missing q" });
  if (isEmpty()) return res.status(400).json({ error: "Upload a PDF first" });

  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Cache-Control", "no-cache");
  res.flushHeaders();

  const send = (obj) => res.write(JSON.stringify(obj) + "\n");

  try {
    const [queryVector] = await embedTexts([q], "RETRIEVAL_QUERY");
    const sources = search(queryVector, 3);
    send({ type: "sources", sources });

    for await (const token of streamAnswer(q, sources)) {
      send({ type: "token", text: token });
    }
    send({ type: "done" });
  } catch (err) {
    console.error(err);
    send({ type: "error", error: err.message });
  }
  res.end();
});
app.listen(3000, () => console.log("Server running on http://localhost:3000"));