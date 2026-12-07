export interface PaginationOptions {
  defaultLimit?: number;
  maxLimit?: number;
}

export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
}

/**
 * Safely parses and clamps pagination query params to prevent unbounded queries / DoS.
 */
export function parsePagination(
  query: Record<string, any>,
  options: PaginationOptions = {}
): ParsedPagination {
  const defaultLimit = options.defaultLimit ?? 10;
  const maxLimit = options.maxLimit ?? 100;

  const rawPage = Number.parseInt(String(query.page ?? '1'), 10);
  const rawLimit = Number.parseInt(String(query.limit ?? String(defaultLimit)), 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

export function buildPaginationMeta(total: number, page: number, limit: number) {
  return {
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Strictly allow-lists sort column and direction to prevent dynamic orderBy injection.
 */
export function parseSort<T extends string>(
  query: Record<string, any>,
  allowedFields: readonly T[],
  defaultField: T,
  defaultOrder: 'asc' | 'desc' = 'desc'
): { field: T; order: 'asc' | 'desc'; orderBy: Record<T, 'asc' | 'desc'> } {
  const rawField = typeof query.sort === 'string' ? query.sort : '';
  const field = (allowedFields as readonly string[]).includes(rawField)
    ? (rawField as T)
    : defaultField;

  const rawOrder = typeof query.order === 'string' ? query.order.toLowerCase() : '';
  const order: 'asc' | 'desc' =
    rawOrder === 'asc' || rawOrder === 'desc' ? rawOrder : defaultOrder;

  return {
    field,
    order,
    orderBy: { [field]: order } as Record<T, 'asc' | 'desc'>,
  };
}

/**
 * Safely parses ISO date range bounds without mutating invalid dates.
 */
export function parseDateRange(
  startDate?: unknown,
  endDate?: unknown
): { gte?: Date; lte?: Date } | undefined {
  const filter: { gte?: Date; lte?: Date } = {};

  if (typeof startDate === 'string' && startDate.trim()) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      filter.gte = start;
    }
  }

  if (typeof endDate === 'string' && endDate.trim()) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      // If date-only string (YYYY-MM-DD), include the full end day
      if (endDate.trim().length <= 10) {
        end.setHours(23, 59, 59, 999);
      }
      filter.lte = end;
    }
  }

  return Object.keys(filter).length > 0 ? filter : undefined;
}
