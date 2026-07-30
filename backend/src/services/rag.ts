import OpenAI from 'openai';
import { query } from '../db/pool';
import { generateEmbedding } from './embeddings';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const CHAT_MODEL = 'gpt-4o-mini';

const SYSTEM_PROMPT = `You are a helpful AI assistant for this business. Answer the customer's question 
based ONLY on the provided context from the business's knowledge base. 
If the answer cannot be found in the context, respond with: 
"I don't know — I couldn't find that information in our knowledge base."
Always cite the document name when using information from it.`;

export interface RAGSource {
  documentTitle: string;
  chunkContent: string;
  similarity: number;
}

export interface RAGResponse {
  answer: string;
  sources: RAGSource[];
}

/**
 * Run a RAG query: embed the user question → semantic search → LLM with context.
 */
export async function queryRAG(
  userId: string,
  question: string,
  conversationHistory?: { role: string; content: string }[]
): Promise<RAGResponse> {
  // 1. Generate query embedding
  const queryEmbedding = await generateEmbedding(question);

  // Format as pgvector literal
  const embeddingStr = `[${queryEmbedding.join(',')}]`;

  // 2. Semantic search: find top 5 most similar chunks
  const searchResult = await query(
    `SELECT dc.content, dc.chunk_index, d.title as document_title,
            1 - (dc.embedding <=> $1::vector) as similarity
     FROM document_chunks dc
     JOIN documents d ON dc.document_id = d.id
     WHERE dc.user_id = $2
     ORDER BY dc.embedding <=> $1::vector
     LIMIT 5`,
    [embeddingStr, userId]
  );

  const sources: RAGSource[] = searchResult.rows.map((row: any) => ({
    documentTitle: row.document_title,
    chunkContent: row.content.substring(0, 200),
    similarity: parseFloat(row.similarity),
  }));

  // 3. Build context string from retrieved chunks
  if (searchResult.rows.length === 0) {
    return {
      answer:
        "I don't know — I couldn't find that information in our knowledge base.",
      sources: [],
    };
  }

  const contextParts = searchResult.rows.map(
    (row: any) =>
      `[Document: ${row.document_title}]\n${row.content}`
  );
  const context = contextParts.join('\n\n');

  // 4. Call LLM with context
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `Context:\n${context}\n\nQuestion: ${question}` },
  ];

  // Insert conversation history if provided (before the latest question)
  if (conversationHistory && conversationHistory.length > 0) {
    // Insert history messages between system prompt and current question
    messages.splice(
      1,
      0,
      ...conversationHistory.map(
        (m) =>
          ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          }) as OpenAI.Chat.Completions.ChatCompletionMessageParam
      )
    );
  }

  const completion = await openai.chat.completions.create({
    model: CHAT_MODEL,
    messages,
    temperature: 0.3,
    max_tokens: 1000,
  });

  const answer =
    completion.choices[0]?.message?.content ||
    "I don't know — I couldn't find that information in our knowledge base.";

  return { answer, sources };
}
