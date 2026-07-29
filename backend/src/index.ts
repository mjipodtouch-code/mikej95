import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { authenticate } from './middleware/auth';
import { runMigrations } from './db/runMigrations';

import healthRouter from './routes/health';
import authRouter from './routes/auth';
import documentsRouter from './routes/documents';
import chatRouter from './routes/chat';
import analyticsRouter from './routes/analytics';

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// Routes
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/documents', authenticate, documentsRouter);
app.use('/api/chat', authenticate, chatRouter);
app.use('/api/analytics', authenticate, analyticsRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Run DB migrations on startup, then start server
async function start() {
  try {
    await runMigrations();
    console.log('Migrations complete');
  } catch (err) {
    console.error('Migration error — starting without migrations:', err);
  }

  app.listen(PORT, () => {
    console.log(`ReceptionAI API server running on port ${PORT}`);
  });
}

start();

export default app;
