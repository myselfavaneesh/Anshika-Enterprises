import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { getDashboardStats } from './dashboard.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);
router.get('/', requirePermission('dashboard:view'), getDashboardStats);

export default router;
