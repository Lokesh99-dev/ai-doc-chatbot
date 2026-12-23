let store = [];

export function clearStore() {
  store = [];
}

export function addChunks(chunks, vectors) {
  chunks.forEach((text, i) => store.push({ text, vector: vectors[i] }));
}

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function search(queryVector, topK = 3) {
  return store
    .map((item) => ({ text: item.text, score: cosine(queryVector, item.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function isEmpty() {
  return store.length === 0;
}