import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import {
  getInventory,
  stockIn,
  stockOut,
  getSerials,
  searchSerials,
  updateSerial,
  deleteSerial,
  serialLookup,
} from './inventory.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('inventory:view'), getInventory);
router.post('/stock-in', requirePermission('inventory:edit'), stockIn);
router.post('/stock-out', requirePermission('inventory:edit'), stockOut);
router.get('/serials/:productId', requirePermission('inventory:view'), getSerials);
router.get('/serial-lookup', requirePermission('inventory:view'), serialLookup);
router.get('/search', requirePermission('inventory:view'), searchSerials);
router.put('/serial/:id', requirePermission('inventory:edit'), updateSerial);
router.delete('/serial/:id', requirePermission('inventory:edit'), deleteSerial);

export default router;
