export function chunkText(text, size = 800, overlap = 150) {
  const clean = text.replace(/\s+/g, " ").trim();
  const chunks = [];
    let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);

    // sentence madhyalo kattakunda, daggara unna "." daggara aapu
    if (end < clean.length) {
      const lastDot = clean.lastIndexOf(". ", end);
      if (lastDot > start + size / 2) end = lastDot + 1;
    }

    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
        start = end - overlap;
    // padam madhyalo modalavvakunda, next space daggara start cheyyi
    const nextSpace = clean.indexOf(" ", start);
    if (nextSpace !== -1 && nextSpace < end) start = nextSpace + 1;
  }
  return chunks;
}