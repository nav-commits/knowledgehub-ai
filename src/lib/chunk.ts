import { Problem } from "./config";
export function chunks(
  pages: string[],
  size = Number(process.env.CHUNK_SIZE || 1200),
  overlap = Number(process.env.CHUNK_OVERLAP || 150),
) {
  if (
    !Number.isInteger(size) ||
    !Number.isInteger(overlap) ||
    size < 80 ||
    size > 1800 ||
    overlap < 0 ||
    overlap >= size
  )
    throw new Problem("Invalid chunk settings.");
  const parts: { body: string; page: number }[] = [];
  pages.forEach((raw, i) => {
    const text = raw.normalize("NFC").replace(/\s+/g, " ").trim();
    for (let j = 0; j < text.length; j += size - overlap) {
      parts.push({ body: text.slice(j, j + size), page: i + 1 });
      if (parts.length > 24)
        throw new Problem(
          "Split this document into smaller files (24 chunks maximum).",
        );
      if (j + size >= text.length) break;
    }
  });
  if (!parts.length)
    throw new Problem("No readable text. Scanned PDFs need OCR before upload.");
  return parts;
}
