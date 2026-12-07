import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import {
  getExpenseCategories,
  createExpenseCategory,
  updateExpenseCategory,
  deleteExpenseCategory,
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from './expense.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/categories', requirePermission('expenses:view'), getExpenseCategories);
router.post('/categories', requirePermission('expenses:create'), createExpenseCategory);
router.put('/categories/:id', requirePermission('expenses:edit'), updateExpenseCategory);
router.delete('/categories/:id', requirePermission('expenses:delete'), deleteExpenseCategory);

router.get('/', requirePermission('expenses:view'), getExpenses);
router.post('/', requirePermission('expenses:create'), createExpense);
router.put('/:id', requirePermission('expenses:edit'), updateExpense);
router.delete('/:id', requirePermission('expenses:delete'), deleteExpense);

export default router;
