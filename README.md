# DocChat AI: Chat with your documents (RAG)

Upload a PDF, Word or text file and ask questions about it. Answers are generated only from the document, streamed token by token, with source citations.

![DocChat AI screenshot](docs/chat.png)

## Features

- Upload PDF, Word (.docx) or text files with automatic text extraction
- Retrieval-Augmented Generation (RAG): chunking, embeddings, semantic search
- Answers grounded in the document, with "I could not find this in the document" when the answer is missing
- Real-time streaming responses (NDJSON over fetch)
- Source citations: each answer links to the passages used, with similarity scores
- Angular 21 UI built with Signals and the new control flow

## How it works

```
Document ──> extract text ──> chunk (800 chars, 150 overlap)
                                   │
                                   ▼
                      Gemini embeddings (3072-dim vectors)
                                   │
                                   ▼
                          in-memory vector store
                                   ▲
Question ──> embed ──> cosine similarity ──> top 3 chunks
                                                  │
                                                  ▼
                       prompt (context + question) ──> LLM ──> streamed answer
```

1. **Extraction:** `pdf-parse` for PDFs, `mammoth` for DOCX, plain read for TXT.
2. **Chunking:** text is split into ~800 character chunks with 150 characters of overlap, cutting at sentence boundaries.
3. **Embedding:** each chunk is converted to a vector with `gemini-embedding-001`.
4. **Retrieval:** the question is embedded and the 3 most similar chunks are found with cosine similarity.
5. **Generation:** the chunks and the question go to Gemini with a system prompt that restricts answers to the given context (temperature 0.2).
6. **Streaming:** the backend sends sources first, then tokens, as newline-delimited JSON. The Angular client reads the stream and updates a signal on each token.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | Angular 21, TypeScript, Signals |
| Backend | Node.js, Express, Multer, pdf-parse, mammoth |
| AI | Google Gemini (embeddings and generation) via `@google/genai` |
| Vector search | Cosine similarity over an in-memory store |

## Project structure

```
backend/    Express API: upload, search, ask, ask-stream
frontend/   Angular chat UI
docs/       Screenshots
```

## Getting started

Requirements: Node.js 20+, Angular CLI, a free [Gemini API key](https://aistudio.google.com/apikey).

**Backend**

```bash
cd backend
npm install
cp .env.example .env      # add your GEMINI_API_KEY (on Windows: copy .env.example .env)
npm start
```

**Frontend**

```bash
cd frontend
npm install
ng serve
```

Open http://localhost:4200, upload a document and start asking questions.

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/upload` | Upload a PDF, DOCX or TXT file (`file` field). Extracts, chunks, embeds and stores it |
| GET | `/search?q=` | Returns the top 3 matching chunks with scores |
| GET | `/ask?q=` | Returns the full answer and its sources |
| GET | `/ask-stream?q=` | Streams sources, then answer tokens (NDJSON) |

## Limitations and next steps

- The vector store is in memory, so data is lost when the server restarts and only one document is held at a time. A production version would use pgvector or Qdrant.
- Scanned PDFs (images without text) need OCR. Old .doc files must be saved as .docx.
- Planned: multiple documents, persistent storage, markdown rendering in answers, deployment.