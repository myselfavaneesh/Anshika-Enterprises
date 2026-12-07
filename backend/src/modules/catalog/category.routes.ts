import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { getCategories, createCategory, updateCategory, deleteCategory } from './category.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('categories:view'), getCategories);
router.post('/', requirePermission('categories:create'), createCategory);
router.put('/:id', requirePermission('categories:edit'), updateCategory);
router.delete('/:id', requirePermission('categories:delete'), deleteCategory);

export default router;
