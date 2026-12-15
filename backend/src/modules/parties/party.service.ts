import prisma from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { mapEntityId } from '../../shared/utils/mapper';
import { CustomerInput, SupplierInput } from './party.validator';

export type PartyKind = 'customer' | 'supplier';

const LABELS: Record<PartyKind, { singular: string; lower: string; docLabel: string }> = {
  customer: { singular: 'Customer', lower: 'customer', docLabel: 'sales' },
  supplier: { singular: 'Supplier', lower: 'supplier', docLabel: 'purchases' },
};

export class PartyService {
  private static getDelegate(kind: PartyKind): any {
    return kind === 'customer' ? prisma.customer : prisma.supplier;
  }

  private static async assertUniqueContact(
    kind: PartyKind,
    phone: string | null,
    email: string | null,
    excludeId?: string
  ): Promise<void> {
    if (!phone && !email) return;

    const orConditions: Array<Record<string, string>> = [];
    if (phone) orConditions.push({ phone });
    if (email) orConditions.push({ email });

    const where: Record<string, any> = {
      deletedAt: null,
      OR: orConditions,
    };
    if (excludeId) {
      where.NOT = { id: excludeId };
    }

    const existing = await this.getDelegate(kind).findFirst({
      where,
      select: { id: true, phone: true, email: true },
    });

    if (!existing) return;

    const label = LABELS[kind].lower;
    const msgSuffix = excludeId ? `doosra ${label} maujood hai.` : `${label} pehle se maujood hai.`;
    if (phone && existing.phone === phone) {
      throw new BadRequestError(`Is phone number (${phone}) ke saath ${msgSuffix}`);
    }
    if (email && existing.email === email) {
      throw new BadRequestError(`Is email id (${email}) ke saath ${msgSuffix}`);
    }
  }

  static async list(kind: PartyKind, lite = false) {
    const cacheKey = `parties:${kind}:${lite ? 'lite' : 'full'}`;
    return cacheService.getOrSet(
      'default-tenant',
      cacheKey,
      async () => {
        const rows = await this.getDelegate(kind).findMany({
          where: { deletedAt: null },
          ...(lite
            ? {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                  gstNumber: true,
                  state: true,
                  stateCode: true,
                  creditLimit: true,
                  outstandingBalance: true,
                },
              }
            : {}),
          orderBy: { name: 'asc' },
        });
        return mapEntityId(rows);
      },
      { ttlSeconds: 120, tags: ['parties'] }
    );
  }

  static async create(kind: PartyKind, data: CustomerInput | SupplierInput) {
    const trimmedPhone = data.phone ? data.phone.trim() : null;
    const trimmedEmail = data.email ? data.email.trim() : null;

    await this.assertUniqueContact(kind, trimmedPhone, trimmedEmail);

    const created = await this.getDelegate(kind).create({
      data: {
        name: data.name,
        phone: trimmedPhone,
        email: trimmedEmail,
        address: data.address,
        gstNumber: data.gstNumber,
        state: data.state,
        stateCode: data.stateCode,
        group: data.group,
        creditLimit: data.creditLimit !== undefined && data.creditLimit !== null ? Number(data.creditLimit) : null,
        outstandingBalance: data.outstandingBalance !== undefined ? Number(data.outstandingBalance) : 0,
      },
    });
    return mapEntityId(created);
  }

  static async update(kind: PartyKind, id: string, data: CustomerInput | SupplierInput) {
    const existing = await this.getDelegate(kind).findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError(`${LABELS[kind].singular} not found`);
    }

    const trimmedPhone = data.phone ? data.phone.trim() : null;
    const trimmedEmail = data.email ? data.email.trim() : null;

    await this.assertUniqueContact(kind, trimmedPhone, trimmedEmail, id);

    const updated = await this.getDelegate(kind).update({
      where: { id },
      data: {
        name: data.name,
        phone: trimmedPhone,
        email: trimmedEmail,
        address: data.address,
        gstNumber: data.gstNumber,
        state: data.state,
        stateCode: data.stateCode,
        group: data.group,
        ...(data.creditLimit !== undefined && {
          creditLimit: data.creditLimit !== null ? Number(data.creditLimit) : null,
        }),
        ...(data.outstandingBalance !== undefined && {
          outstandingBalance: Number(data.outstandingBalance),
        }),
      },
    });
    return mapEntityId(updated);
  }

  static async softDelete(kind: PartyKind, id: string) {
    const existing = await this.getDelegate(kind).findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError(`${LABELS[kind].singular} not found`);
    }

    const entityType = kind === 'customer' ? 'CUSTOMER' : 'SUPPLIER';
    const [docsCount, paymentsCount] = await Promise.all([
      kind === 'customer'
        ? prisma.sale.count({ where: { customerId: id, deletedAt: null } })
        : prisma.purchase.count({ where: { supplierId: id, deletedAt: null } }),
      prisma.payment.count({ where: { entityId: id, entityType, deletedAt: null } }),
    ]);

    if (docsCount > 0 || paymentsCount > 0) {
      throw new BadRequestError(
        `Cannot delete ${LABELS[kind].lower} with associated ${LABELS[kind].docLabel} or payments.`
      );
    }

    await this.getDelegate(kind).update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
