import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { getProducts, createProduct, updateProduct, deleteProduct } from './product.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('products:view'), getProducts);
router.post('/', requirePermission('products:create'), createProduct);
router.put('/:id', requirePermission('products:edit'), updateProduct);
router.delete('/:id', requirePermission('products:delete'), deleteProduct);

export default router;
