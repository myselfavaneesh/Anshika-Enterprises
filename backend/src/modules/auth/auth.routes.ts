import express from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../core/security/auth.middleware';
import { env } from '../../core/config/env';
import {
  login,
  seedAdmin,
  getSessions,
  logout,
  logoutAllOther,
  getLoginHistory,
} from './auth.controller';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

const router = express.Router();

router.post('/login', loginLimiter, login);
router.get('/sessions', authenticate, getSessions);
router.post('/logout', authenticate, logout);
router.post('/logout-all', authenticate, logoutAllOther);
router.get('/history', authenticate, getLoginHistory);

if (!env.IS_PRODUCTION) {
  router.post('/seed', seedAdmin);
}

export default router;
