import { query } from '../db/pool';
import { extractText } from './extractor';
import { chunkText } from './chunker';
import { generateEmbeddings } from './embeddings';

/**
 * Index a document: extract text → chunk → embed → store in document_chunks.
 * Marks the document as indexed = true on success.
 */
export async function indexDocument(documentId: string, userId: string): Promise<void> {
  // 1. Fetch document from DB
  const docResult = await query(
    'SELECT id, user_id, title, type, file_path, content FROM documents WHERE id = $1 AND user_id = $2',
    [documentId, userId]
  );

  if (docResult.rows.length === 0) {
    throw new Error(`Document not found: ${documentId}`);
  }

  const doc = docResult.rows[0];
  let text: string;

  // 2. Extract text based on type
  if (doc.type === 'faq') {
    // FAQs have their content stored as JSON: { question, answer }
    // We extract the answer (and question) as plain text.
    try {
      const parsed = JSON.parse(doc.content || '{}');
      text = `Question: ${parsed.question || ''}\nAnswer: ${parsed.answer || ''}`;
    } catch {
      text = doc.content || '';
    }
  } else if (doc.type === 'txt') {
    // For .txt, content is already stored during upload; fall back to file if needed
    if (doc.content) {
      text = doc.content;
    } else {
      text = await extractText(doc.file_path, 'text/plain');
    }
  } else if (doc.type === 'pdf') {
    text = await extractText(doc.file_path, 'application/pdf');
  } else if (doc.type === 'docx') {
    text = await extractText(
      doc.file_path,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
  } else {
    throw new Error(`Unsupported document type for indexing: ${doc.type}`);
  }

  if (!text || text.trim().length === 0) {
    console.warn(`No text extracted from document ${documentId}, marking as indexed anyway`);
    await query(
      'UPDATE documents SET indexed = true, updated_at = NOW() WHERE id = $1',
      [documentId]
    );
    return;
  }

  // 3. Chunk text
  const chunks = chunkText(text);

  if (chunks.length === 0) {
    await query(
      'UPDATE documents SET indexed = true, updated_at = NOW() WHERE id = $1',
      [documentId]
    );
    return;
  }

  // 4. Generate embeddings for all chunks
  const embeddings = await generateEmbeddings(chunks);

  // 5. Delete existing chunks for this document (re-index scenario)
  await query(
    'DELETE FROM document_chunks WHERE document_id = $1',
    [documentId]
  );

  // 6. Insert all chunks with embeddings
  for (let i = 0; i < chunks.length; i++) {
    const embedding = embeddings[i];
    // Format the embedding array as a pgvector literal: [0.1, 0.2, ...]::vector
    const embeddingStr = `[${embedding.join(',')}]`;

    await query(
      `INSERT INTO document_chunks (document_id, user_id, chunk_index, content, embedding, metadata)
       VALUES ($1, $2, $3, $4, $5::vector, $6)`,
      [
        documentId,
        userId,
        i,
        chunks[i],
        embeddingStr,
        JSON.stringify({ documentTitle: doc.title, documentType: doc.type }),
      ]
    );
  }

  // 7. Mark document as indexed
  await query(
    'UPDATE documents SET indexed = true, updated_at = NOW() WHERE id = $1',
    [documentId]
  );

  console.log(
    `Indexed document ${documentId} (${doc.title}): ${chunks.length} chunks stored`
  );
}
