import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
  getStockTransfers,
  createStockTransfer,
} from './warehouse.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('warehouses:view', 'inventory:view'), getWarehouses);
router.post('/', requirePermission('warehouses:create', 'inventory:edit'), createWarehouse);
router.put('/:id', requirePermission('warehouses:edit', 'inventory:edit'), updateWarehouse);
router.delete('/:id', requirePermission('warehouses:delete', 'inventory:edit'), deleteWarehouse);

router.get('/transfers', requirePermission('warehouses:view', 'inventory:view'), getStockTransfers);
router.post('/transfers', requirePermission('warehouses:create', 'inventory:edit'), createStockTransfer);

export default router;
