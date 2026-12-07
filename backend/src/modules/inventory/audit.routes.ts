import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { getAudits, createAudit } from './audit.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('inventory:view'), getAudits);
router.post('/', requirePermission('inventory:edit'), createAudit);

export default router;
