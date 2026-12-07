import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { isStaffRole } from '../../core/security/staffShield';
import { ProductSchema } from './catalog.validator';
import { ProductService } from './product.service';

export const getProducts = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await ProductService.listProducts(req.query, isStaffRole(req.user));
  res.json(result);
});

export const createProduct = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = ProductSchema.parse(req.body);
  const product = await ProductService.createProduct(parsed, isStaffRole(req.user));
  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = ProductSchema.parse(req.body);
  const product = await ProductService.updateProduct(req.params.id as string, parsed, isStaffRole(req.user));
  res.json(product);
});

export const deleteProduct = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  await ProductService.deleteProduct(req.params.id as string);
  res.json({ message: 'Product deleted' });
});
