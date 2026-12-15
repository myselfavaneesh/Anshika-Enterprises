import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import { env } from './core/config/env';
import { logger } from './core/logger/logger';
import { globalErrorHandler } from './core/http/errorHandler';
import { getDbSyncStatus } from './core/sync/dbSyncService';
import cacheService from './core/cache/cacheService';
import { registerModules } from './modules';

const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5000',
  'http://localhost',
  'https://localhost',
  'capacitor://localhost',
];

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(compression());
  app.use(
    cors({
      origin: [...env.ALLOWED_ORIGINS, ...DEFAULT_ORIGINS],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    message: { error: 'Too many requests, please slow down.' },
  });
  app.use('/api/', apiLimiter);

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { error: 'Too many login attempts from this IP. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/auth/login', loginLimiter);

  app.use(
    morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) },
    })
  );

  // Mount Modular Monolith Domain Contexts
  registerModules(app);

  // Health & Readiness
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      architecture: 'modular-monolith',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      dbSync: getDbSyncStatus(),
      cache: cacheService.getStatus(),
    });
  });

  app.get('/', (_req, res) => {
    res.json({ message: 'Anshika Enterprises API is running', status: 'ok' });
  });

  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use(globalErrorHandler);

  return app;
}
