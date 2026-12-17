export const ALL_PERMISSIONS = [
  'dashboard:view',
  'products:view', 'products:create', 'products:edit', 'products:delete',
  'categories:view', 'categories:create', 'categories:edit', 'categories:delete',
  'inventory:view', 'inventory:edit',
  'sales:view', 'sales:create', 'sales:edit', 'sales:delete',
  'purchases:view', 'purchases:create', 'purchases:edit', 'purchases:delete',
  'quotations:view', 'quotations:create', 'quotations:edit', 'quotations:delete',
  'parties:view', 'parties:create', 'parties:edit', 'parties:delete',
  'payments:view', 'payments:create',
  'reports:view',
  'staff:view', 'staff:create', 'staff:edit', 'staff:delete',
] as const;

export const ROLE_PRESETS: Record<string, string[]> = {
  admin: [...ALL_PERMISSIONS],
  manager: [
    'dashboard:view',
    'products:view', 'products:create', 'products:edit',
    'categories:view', 'categories:create', 'categories:edit',
    'inventory:view', 'inventory:edit',
    'sales:view', 'sales:create', 'sales:edit',
    'purchases:view', 'purchases:create', 'purchases:edit',
    'quotations:view', 'quotations:create', 'quotations:edit',
    'parties:view', 'parties:create', 'parties:edit',
    'payments:view', 'payments:create',
    'reports:view',
  ],
  staff: [
    'dashboard:view',
    'products:view',
    'categories:view',
    'inventory:view',
    'sales:view', 'sales:create',
    'quotations:view', 'quotations:create',
    'parties:view',
    'payments:view',
  ],
};
