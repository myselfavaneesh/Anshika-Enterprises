import prisma, { PrismaTransactionClient } from '../../core/database/prisma';

export type SequenceEntityType = 'sale' | 'quotation' | 'purchaseOrder' | 'transfer';

export function buildFinancialYearPrefix(basePrefix: string, date = new Date()): string {
  const year = date.getFullYear().toString().slice(-2);
  const nextYear = (date.getFullYear() + 1).toString().slice(-2);
  return `${basePrefix}/${year}-${nextYear}/`;
}

/**
 * Atomically generates the next integer sequence for a given prefix (e.g. 'INV/26-27/').
 * Uses row-level atomic increment via invoiceSequence.update/upsert to prevent race conditions.
 */
export async function getNextSequenceNumber(
  tx: PrismaTransactionClient | null | undefined,
  prefix: string,
  entityType: SequenceEntityType
): Promise<number> {
  const client = tx || prisma;

  const existing = await client.invoiceSequence.findUnique({
    where: { id: prefix },
  });

  if (existing) {
    const seq = await client.invoiceSequence.update({
      where: { id: prefix },
      data: { lastValue: { increment: 1 } },
    });
    return seq.lastValue;
  }

  let maxNum = 0;
  if (entityType === 'sale') {
    const latest = await client.sale.findFirst({
      where: { invoiceNumber: { startsWith: prefix } },
      orderBy: { invoiceNumber: 'desc' },
      select: { invoiceNumber: true },
    });
    if (latest) {
      const num = parseInt(latest.invoiceNumber.replace(prefix, ''), 10);
      if (!Number.isNaN(num)) maxNum = num;
    }
  } else if (entityType === 'quotation') {
    const latest = await client.quotation.findFirst({
      where: { quotationNumber: { startsWith: prefix } },
      orderBy: { quotationNumber: 'desc' },
      select: { quotationNumber: true },
    });
    if (latest) {
      const num = parseInt(latest.quotationNumber.replace(prefix, ''), 10);
      if (!Number.isNaN(num)) maxNum = num;
    }
  } else if (entityType === 'purchaseOrder') {
    const latest = await client.purchaseOrder.findFirst({
      where: { poNumber: { startsWith: prefix } },
      orderBy: { poNumber: 'desc' },
      select: { poNumber: true },
    });
    if (latest) {
      const num = parseInt(latest.poNumber.replace(prefix, ''), 10);
      if (!Number.isNaN(num)) maxNum = num;
    }
  } else if (entityType === 'transfer') {
    const latest = await client.stockTransfer.findFirst({
      where: { transferNumber: { startsWith: prefix } },
      orderBy: { transferNumber: 'desc' },
      select: { transferNumber: true },
    });
    if (latest) {
      const num = parseInt(latest.transferNumber.replace(prefix, ''), 10);
      if (!Number.isNaN(num)) maxNum = num;
    }
  }

  const seq = await client.invoiceSequence.upsert({
    where: { id: prefix },
    create: { id: prefix, lastValue: maxNum + 1 },
    update: { lastValue: { increment: 1 } },
  });
  return seq.lastValue;
}
