import { Router, Request, Response } from 'express';
import { queryRAG } from '../services/rag';

const router = Router();

// POST /api/chat — send a message to the chatbot
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { question, sessionId, conversationHistory } = req.body;

    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      res.status(400).json({ error: 'Question is required' });
      return;
    }

    // Validate conversationHistory if provided
    let history: { role: string; content: string }[] | undefined;
    if (conversationHistory) {
      if (!Array.isArray(conversationHistory)) {
        res.status(400).json({ error: 'conversationHistory must be an array' });
        return;
      }
      history = conversationHistory.map((m: any) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.content || ''),
      }));
    }

    const result = await queryRAG(userId, question.trim(), history);

    res.json({
      answer: result.answer,
      sources: result.sources,
      ...(sessionId ? { sessionId } : {}),
    });
  } catch (err: any) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'Failed to process chat message' });
  }
});

// GET /api/chat/history/:sessionId — get conversation history
router.get('/history/:sessionId', (_req: Request, res: Response): void => {
  res.status(501).json({ message: 'Chat history — not yet implemented' });
});

export default router;
