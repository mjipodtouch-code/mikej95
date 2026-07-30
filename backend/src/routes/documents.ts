import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { query } from '../db/pool';
import { upload } from '../config/upload';
import { indexDocument } from '../services/indexer';

const router = Router();

// POST /api/documents/upload — upload a new document
router.post('/upload', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }

    const { originalname, path: filePath, size, mimetype } = req.file;

    let type: string;
    if (mimetype === 'application/pdf') type = 'pdf';
    else if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') type = 'docx';
    else if (mimetype === 'text/plain') type = 'txt';
    else {
      res.status(400).json({ error: `Unsupported file type: ${mimetype}` });
      return;
    }

    // For .txt files, read the content directly
    let content: string | null = null;
    if (type === 'txt') {
      try {
        content = fs.readFileSync(filePath, 'utf-8');
      } catch {
        // If we can't read the file, just store the metadata
      }
    }

    const title = originalname;

    const result = await query(
      `INSERT INTO documents (user_id, title, type, file_path, file_size, content)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, title, type, file_size, indexed, created_at`,
      [userId, title, type, filePath, size, content]
    );

    const doc = result.rows[0];

    // Auto-index .txt files (fire and forget — don't block the response)
    if (type === 'txt') {
      indexDocument(doc.id, userId).catch((err) => {
        console.error(`Auto-index failed for document ${doc.id}:`, err);
      });
    }

    res.status(201).json({
      document: {
        id: doc.id,
        title: doc.title,
        type: doc.type,
        fileSize: parseInt(doc.file_size, 10),
        indexed: doc.indexed,
        createdAt: doc.created_at,
      },
    });
  } catch (err: any) {
    console.error('Document upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to upload document' });
  }
});

// GET /api/documents — list all documents for authenticated user
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type } = req.query;

    let queryText = 'SELECT id, title, type, file_path, file_size, content, indexed, created_at, updated_at FROM documents WHERE user_id = $1';
    const params: unknown[] = [userId];

    if (type && ['pdf', 'docx', 'txt', 'faq'].includes(type as string)) {
      queryText += ' AND type = $2';
      params.push(type);
    }

    queryText += ' ORDER BY created_at DESC';

    const result = await query(queryText, params);

    const documents = result.rows.map((doc: any) => ({
      id: doc.id,
      title: doc.title,
      type: doc.type,
      filePath: doc.file_path,
      fileSize: doc.file_size ? parseInt(doc.file_size, 10) : null,
      content: doc.content,
      indexed: doc.indexed,
      createdAt: doc.created_at,
      updatedAt: doc.updated_at,
    }));

    res.json({ documents });
  } catch (err: any) {
    console.error('Document list error:', err);
    res.status(500).json({ error: err.message || 'Failed to list documents' });
  }
});

// DELETE /api/documents/:id — delete a document
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    // Verify ownership and get file path
    const result = await query(
      'SELECT file_path FROM documents WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    const filePath = result.rows[0].file_path;

    // Delete from database (document_chunks cascade via ON DELETE CASCADE)
    await query('DELETE FROM documents WHERE id = $1 AND user_id = $2', [id, userId]);

    // Remove file from disk if it exists
    if (filePath) {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (err) {
        console.warn(`Could not delete file at ${filePath}:`, err);
      }
    }

    res.json({ success: true });
  } catch (err: any) {
    console.error('Document delete error:', err);
    res.status(500).json({ error: err.message || 'Failed to delete document' });
  }
});

// POST /api/documents/faq — add a new FAQ
router.post('/faq', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { question, answer } = req.body;

    if (!question || !answer) {
      res.status(400).json({ error: 'Both question and answer are required' });
      return;
    }

    const content = JSON.stringify({ question, answer });
    const title = question.length > 100 ? question.substring(0, 97) + '...' : question;

    const result = await query(
      `INSERT INTO documents (user_id, title, type, content)
       VALUES ($1, $2, 'faq', $3)
       RETURNING id, title, content, created_at`,
      [userId, title, content]
    );

    const doc = result.rows[0];

    // Auto-index FAQ after creation (fire and forget)
    indexDocument(doc.id, userId).catch((err) => {
      console.error(`Auto-index failed for FAQ ${doc.id}:`, err);
    });

    res.status(201).json({
      document: {
        id: doc.id,
        title: doc.title,
        content: doc.content,
        createdAt: doc.created_at,
      },
    });
  } catch (err: any) {
    console.error('FAQ creation error:', err);
    res.status(500).json({ error: err.message || 'Failed to create FAQ' });
  }
});

// PUT /api/documents/faq/:id — update an existing FAQ
router.put('/faq/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { question, answer } = req.body;

    if (!question || !answer) {
      res.status(400).json({ error: 'Both question and answer are required' });
      return;
    }

    // Verify ownership
    const check = await query(
      'SELECT id FROM documents WHERE id = $1 AND user_id = $2 AND type = $3',
      [id, userId, 'faq']
    );

    if (check.rows.length === 0) {
      res.status(404).json({ error: 'FAQ not found' });
      return;
    }

    const content = JSON.stringify({ question, answer });
    const title = question.length > 100 ? question.substring(0, 97) + '...' : question;

    const result = await query(
      `UPDATE documents SET title = $1, content = $2, updated_at = NOW()
       WHERE id = $3 AND user_id = $4
       RETURNING id, title, content, updated_at`,
      [title, content, id, userId]
    );

    const doc = result.rows[0];

    // Re-index updated FAQ (fire and forget)
    indexDocument(doc.id, userId).catch((err) => {
      console.error(`Re-index failed for FAQ ${doc.id}:`, err);
    });

    res.json({
      document: {
        id: doc.id,
        title: doc.title,
        content: doc.content,
        updatedAt: doc.updated_at,
      },
    });
  } catch (err: any) {
    console.error('FAQ update error:', err);
    res.status(500).json({ error: err.message || 'Failed to update FAQ' });
  }
});

// POST /api/documents/:id/index — trigger indexing for a document
router.post('/:id/index', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    // Verify ownership
    const check = await query(
      'SELECT id FROM documents WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (check.rows.length === 0) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    // Run the indexing pipeline
    await indexDocument(id, userId);

    res.json({ document: { id, indexed: true } });
  } catch (err: any) {
    console.error('Indexing error:', err);
    res.status(500).json({ error: err.message || 'Failed to index document' });
  }
});

export default router;
