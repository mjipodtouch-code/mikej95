import { Router } from 'express';

const router = Router();

// POST /api/auth/signup
router.post('/signup', (_req, res) => {
  res.status(501).json({ message: 'Signup endpoint — not yet implemented' });
});

// POST /api/auth/login
router.post('/login', (_req, res) => {
  res.status(501).json({ message: 'Login endpoint — not yet implemented' });
});

// POST /api/auth/refresh
router.post('/refresh', (_req, res) => {
  res.status(501).json({ message: 'Token refresh — not yet implemented' });
});

// GET /api/auth/me
router.get('/me', (_req, res) => {
  res.status(501).json({ message: 'Current user — not yet implemented' });
});

export default router;
