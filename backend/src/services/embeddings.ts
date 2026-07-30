import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const EMBEDDING_MODEL = 'text-embedding-3-small';
const EMBEDDING_DIMENSIONS = 1536;

/**
 * Generate a single embedding vector for a text string.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const embeddings = await generateEmbeddings([text]);
  return embeddings[0];
}

/**
 * Generate embedding vectors for multiple text strings.
 * Batches them into a single API call when possible.
 * Includes retry with exponential backoff for rate limits.
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  // OpenAI allows batching multiple inputs in one call (up to 2048 per the docs)
  const batchSize = 500;
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);

    const embeddings = await callWithRetry(async () => {
      const response = await openai.embeddings.create({
        model: EMBEDDING_MODEL,
        input: batch,
        dimensions: EMBEDDING_DIMENSIONS,
      });

      return response.data
        .sort((a, b) => a.index - b.index)
        .map((item) => item.embedding);
    });

    allEmbeddings.push(...embeddings);
  }

  return allEmbeddings;
}

/**
 * Retry wrapper with exponential backoff (3 attempts).
 */
async function callWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;

      // Only retry on rate limits (429) or server errors (5xx)
      const status = err?.status || err?.response?.status;
      if (status === 429 || (status && status >= 500)) {
        const delayMs = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
        console.warn(
          `OpenAI API retry attempt ${attempt + 1}/${maxRetries} after ${delayMs}ms (status: ${status})`
        );
        await sleep(delayMs);
        continue;
      }

      throw err;
    }
  }

  throw lastError || new Error('Max retries exceeded');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
