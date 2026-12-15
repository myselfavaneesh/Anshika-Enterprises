import prisma from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { parseDateRange } from '../../core/database/pagination';
import { mapEntityId } from '../../shared/utils/mapper';
import { ExpenseCategoryInput, ExpenseInput } from './expense.validator';

export class ExpenseService {
  static async listCategories() {
    return cacheService.getOrSet(
      'default-tenant',
      'expense-categories:list',
      async () => prisma.expenseCategory.findMany({ orderBy: { name: 'asc' } }),
      { ttlSeconds: 300, tags: ['expense-categories'] }
    );
  }

  static async createCategory(data: ExpenseCategoryInput) {
    const exists = await prisma.expenseCategory.findUnique({ where: { name: data.name } });
    if (exists) {
      throw new BadRequestError('Expense category already exists');
    }
    return prisma.expenseCategory.create({ data });
  }

  static async updateCategory(id: string, data: ExpenseCategoryInput) {
    return prisma.expenseCategory.update({
      where: { id },
      data,
    });
  }

  static async deleteCategory(id: string) {
    const count = await prisma.expense.count({ where: { categoryId: id, deletedAt: null } });
    if (count > 0) {
      throw new BadRequestError('Cannot delete category because it has expenses linked to it.');
    }
    await prisma.expenseCategory.delete({ where: { id } });
  }

  static async listExpenses(query: { startDate?: string; endDate?: string; categoryId?: string }) {
    const where: Record<string, any> = { deletedAt: null };
    const dateRange = parseDateRange(query.startDate, query.endDate);
    if (dateRange) {
      where.date = dateRange;
    }
    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

    const expenses = await prisma.expense.findMany({
      where,
      include: { category: { select: { id: true, name: true } } },
      orderBy: { date: 'desc' },
    });
    return mapEntityId(expenses);
  }

  static async createExpense(data: ExpenseInput) {
    const expense = await prisma.expense.create({
      data: {
        categoryId: data.categoryId,
        amount: data.amount,
        date: new Date(data.date),
        paymentMode: data.paymentMode || null,
        referenceNumber: data.referenceNumber || null,
        notes: data.notes || null,
      },
      include: { category: true },
    });
    return mapEntityId(expense);
  }

  static async updateExpense(id: string, data: ExpenseInput) {
    const existing = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new NotFoundError('Expense not found');
    }
    const updated = await prisma.expense.update({
      where: { id },
      data: {
        categoryId: data.categoryId,
        amount: data.amount,
        date: new Date(data.date),
        paymentMode: data.paymentMode || null,
        referenceNumber: data.referenceNumber || null,
        notes: data.notes || null,
      },
      include: { category: true },
    });
    return mapEntityId(updated);
  }

  static async deleteExpense(id: string) {
    const existing = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new NotFoundError('Expense not found');
    }
    await prisma.expense.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
