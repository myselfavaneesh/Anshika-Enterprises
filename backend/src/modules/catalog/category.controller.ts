import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { CategorySchema } from './catalog.validator';
import { CategoryService } from './category.service';

export const getCategories = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const categories = await CategoryService.listCategories();
  res.json(categories);
});

export const createCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = CategorySchema.parse(req.body);
  const category = await CategoryService.createCategory(parsed);
  res.status(201).json(category);
});

export const updateCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = CategorySchema.parse(req.body);
  const category = await CategoryService.updateCategory(req.params.id as string, parsed);
  res.json(category);
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await CategoryService.deleteCategory(req.params.id as string);
  res.json({ message: 'Category deleted' });
});
