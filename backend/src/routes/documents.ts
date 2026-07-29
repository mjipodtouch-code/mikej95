import { Router } from 'express';

const router = Router();

// GET /api/documents — list all documents
router.get('/', (_req, res) => {
  res.status(501).json({ message: 'Document listing — not yet implemented' });
});

// POST /api/documents/upload — upload a new document
router.post('/upload', (_req, res) => {
  res.status(501).json({ message: 'Document upload — not yet implemented' });
});

// DELETE /api/documents/:id — delete a document
router.delete('/:id', (_req, res) => {
  res.status(501).json({ message: 'Document deletion — not yet implemented' });
});

export default router;
