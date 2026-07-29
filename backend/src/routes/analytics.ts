import { Router } from 'express';

const router = Router();

// GET /api/analytics/overview — get dashboard overview stats
router.get('/overview', (_req, res) => {
  res.status(501).json({ message: 'Analytics overview — not yet implemented' });
});

// GET /api/analytics/conversations — get conversation metrics
router.get('/conversations', (_req, res) => {
  res.status(501).json({ message: 'Conversation metrics — not yet implemented' });
});

export default router;
