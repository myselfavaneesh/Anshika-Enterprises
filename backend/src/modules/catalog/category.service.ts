import prisma from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { mapEntityId } from '../../shared/utils/mapper';
import { CategoryInput } from './catalog.validator';

export class CategoryService {
  static async listCategories() {
    return cacheService.getOrSet(
      'default-tenant',
      'categories:list',
      async () => {
        const categories = await prisma.category.findMany({
          orderBy: { name: 'asc' },
        });
        return mapEntityId(categories);
      },
      { ttlSeconds: 300, tags: ['categories'] }
    );
  }

  static async createCategory(data: CategoryInput) {
    const existing = await prisma.category.findUnique({ where: { name: data.name } });
    if (existing) {
      throw new BadRequestError('Category already exists');
    }
    const category = await prisma.category.create({ data });
    return mapEntityId(category);
  }

  static async updateCategory(id: string, data: CategoryInput) {
    const category = await prisma.category.update({
      where: { id },
      data,
    });
    return mapEntityId(category);
  }

  static async deleteCategory(id: string) {
    const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      throw new NotFoundError('Category not found');
    }
    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      throw new BadRequestError('Cannot delete category that is in use by products');
    }
    await prisma.category.delete({ where: { id } });
  }
}
