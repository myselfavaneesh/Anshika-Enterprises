export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatShortCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount || 0);
  return `₹${num.toFixed(2)}`;
}

export function formatIndianDate(dateValue: string | Date): string {
  return new Date(dateValue).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getEntityId(entity: { _id?: string; id?: string } | string | null | undefined): string {
  if (!entity) return '';
  if (typeof entity === 'string') return entity;
  return entity._id || entity.id || '';
}
