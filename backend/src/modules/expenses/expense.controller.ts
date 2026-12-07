import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { ExpenseCategorySchema, ExpenseSchema } from './expense.validator';
import { ExpenseService } from './expense.service';

export const getExpenseCategories = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const categories = await ExpenseService.listCategories();
  res.json(categories);
});

export const createExpenseCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = ExpenseCategorySchema.parse(req.body);
  const category = await ExpenseService.createCategory(parsed);
  res.status(201).json(category);
});

export const updateExpenseCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = ExpenseCategorySchema.parse(req.body);
  const category = await ExpenseService.updateCategory(req.params.id as string, parsed);
  res.json(category);
});

export const deleteExpenseCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await ExpenseService.deleteCategory(req.params.id as string);
  res.status(204).send();
});

export const getExpenses = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { startDate, endDate, categoryId } = req.query as Record<string, string | undefined>;
  const expenses = await ExpenseService.listExpenses({ startDate, endDate, categoryId });
  res.json(expenses);
});

export const createExpense = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = ExpenseSchema.parse(req.body);
  const expense = await ExpenseService.createExpense(parsed);
  res.status(201).json(expense);
});

export const updateExpense = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = ExpenseSchema.parse(req.body);
  const expense = await ExpenseService.updateExpense(req.params.id as string, parsed);
  res.json(expense);
});

export const deleteExpense = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await ExpenseService.deleteExpense(req.params.id as string);
  res.status(204).send();
});
