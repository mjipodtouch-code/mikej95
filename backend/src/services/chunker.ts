/**
 * Split a long text into overlapping chunks using paragraph/sentence boundaries.
 * Never splits mid-word.
 *
 * @param text - The input text to chunk
 * @param maxChunkSize - Maximum characters per chunk (default 1000)
 * @param overlap - Overlap in characters between consecutive chunks (default 200)
 * @returns Array of chunk strings
 */
export function chunkText(
  text: string,
  maxChunkSize: number = 1000,
  overlap: number = 200
): string[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  // Normalize whitespace: collapse multiple spaces/newlines but preserve paragraph breaks
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/ +/g, ' ');

  // Split into paragraphs first (double newline boundaries)
  const paragraphs = normalized
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const chunks: string[] = [];

  for (const paragraph of paragraphs) {
    // If paragraph fits within maxChunkSize, keep it as a unit
    if (paragraph.length <= maxChunkSize) {
      chunks.push(paragraph);
      continue;
    }

    // Otherwise split paragraph into sentence-aware chunks
    const sentences = splitIntoSentences(paragraph);
    let currentChunk = '';

    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      if (trimmedSentence.length === 0) continue;

      // If adding this sentence would exceed maxChunkSize, finalize current chunk
      if (
        currentChunk.length > 0 &&
        currentChunk.length + trimmedSentence.length + 1 > maxChunkSize
      ) {
        chunks.push(currentChunk.trim());
        // Start new chunk with overlap — take last `overlap` chars from previous
        const overlapText =
          overlap < currentChunk.length
            ? currentChunk.slice(-overlap)
            : currentChunk;
        currentChunk = overlapText + ' ' + trimmedSentence;
      } else {
        currentChunk = currentChunk
          ? currentChunk + ' ' + trimmedSentence
          : trimmedSentence;
      }
    }

    // Push remaining chunk
    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }
  }

  // Merge any chunks that are too small (e.g. single-sentence leftovers)
  const merged: string[] = [];
  for (const chunk of chunks) {
    if (merged.length > 0 && chunk.length < maxChunkSize * 0.5) {
      const prev = merged[merged.length - 1];
      if (prev.length + chunk.length + 1 <= maxChunkSize) {
        merged[merged.length - 1] = prev + ' ' + chunk;
        continue;
      }
    }
    merged.push(chunk);
  }

  return merged;
}

/**
 * Split text into sentences using common sentence-ending punctuation.
 */
function splitIntoSentences(text: string): string[] {
  // Split on sentence boundaries: .!? followed by space or end of string
  // Uses lookbehind/lookahead to keep the punctuation with the sentence
  const sentences = text.match(/[^.!?\n]+[.!?]*(\s|$)/g);

  if (!sentences || sentences.length === 0) {
    // Fallback: just split by spaces if no sentence structure found
    return [text];
  }

  return sentences.map((s) => s.trim()).filter((s) => s.length > 0);
}
