import cacheService from './cacheService';

const DEFAULT_TENANT_ID = 'default-tenant';

/**
 * Deterministic mapping from Prisma model mutations to cache tags.
 * Ensures any write automatically invalidates all dependent read caches
 * so stale data / delayed updates cannot persist.
 */
const MODEL_CACHE_TAGS: Record<string, string[]> = {
  Category: ['categories', 'products', 'dashboard', 'reports'],
  Product: ['products', 'dashboard', 'reports'],
  Inventory: ['products', 'dashboard', 'reports'],
  InventoryTransaction: ['products', 'dashboard', 'reports'],
  ProductUnit: ['products', 'dashboard', 'reports'],
  Customer: ['parties', 'dashboard', 'reports'],
  Supplier: ['parties', 'dashboard', 'reports'],
  Payment: ['parties', 'dashboard', 'reports'],
  Sale: ['dashboard', 'reports', 'products', 'parties'],
  SaleItem: ['dashboard', 'reports', 'products'],
  SalePayment: ['dashboard', 'reports', 'parties'],
  SaleService: ['dashboard', 'reports'],
  SaleComboGroup: ['dashboard', 'reports'],
  Purchase: ['dashboard', 'reports', 'products', 'parties'],
  PurchaseItem: ['dashboard', 'reports', 'products'],
  PurchaseOrder: ['dashboard', 'reports', 'parties'],
  PurchaseOrderItem: ['dashboard', 'reports'],
  Quotation: ['dashboard', 'reports'],
  QuotationItem: ['dashboard', 'reports'],
  QuotationService: ['dashboard', 'reports'],
  QuotationComboGroup: ['dashboard', 'reports'],
  ExpenseCategory: ['expense-categories', 'reports', 'dashboard'],
  Expense: ['reports', 'dashboard'],
  BusinessProfile: ['profile'],
};

export function getCacheTagsForModel(modelName: string | undefined): string[] {
  if (!modelName) {
    return Array.from(new Set(Object.values(MODEL_CACHE_TAGS).flat()));
  }
  const normalized = modelName.charAt(0).toUpperCase() + modelName.slice(1);
  return MODEL_CACHE_TAGS[normalized] || [];
}

export async function invalidateCacheForModel(
  modelName: string | undefined,
  tenantId: string = DEFAULT_TENANT_ID
): Promise<void> {
  const tags = getCacheTagsForModel(modelName);
  if (tags.length === 0) return;
  await cacheService.invalidateTags?.(tenantId, tags);
}

export async function invalidateCacheForModels(
  modelNames: Iterable<string>,
  tenantId: string = DEFAULT_TENANT_ID
): Promise<void> {
  const tags = new Set<string>();
  for (const name of modelNames) {
    for (const tag of getCacheTagsForModel(name)) {
      tags.add(tag);
    }
  }
  if (tags.size === 0) return;
  await cacheService.invalidateTags?.(tenantId, Array.from(tags));
}
