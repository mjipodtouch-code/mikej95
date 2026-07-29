import { Router } from 'express';

const router = Router();

// POST /api/chat — send a message to the chatbot
router.post('/', (_req, res) => {
  res.status(501).json({ message: 'Chat endpoint — not yet implemented' });
});

// GET /api/chat/history/:sessionId — get conversation history
router.get('/history/:sessionId', (_req, res) => {
  res.status(501).json({ message: 'Chat history — not yet implemented' });
});

export default router;
