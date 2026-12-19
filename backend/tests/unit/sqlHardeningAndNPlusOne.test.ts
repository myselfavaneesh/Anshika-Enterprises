/// <reference types="jest" />

import { translatePrismaError, isRetryableDbError, BadRequestError } from '../../src/core/database/errors';
import { parsePagination, parseSort, parseDateRange } from '../../src/core/database/pagination';
import { escapeHtml } from '../../src/core/security/htmlEscape';
import {
  shieldProductForStaff,
  shieldSerialLookupForStaff,
  shieldSaleForStaff,
} from '../../src/core/security/staffShield';
import { getTemplateHTML } from '../../src/modules/documents/pdf/pdfGenerator';
import { InventoryService } from '../../src/modules/inventory/inventory.service';
import prisma from '../../src/core/database/prisma';

jest.mock('../../src/core/database/prisma', () => {
  const mockTx = {
    product: { findUnique: jest.fn() },
    productUnit: { createMany: jest.fn(), updateMany: jest.fn() },
    inventory: { upsert: jest.fn(), updateMany: jest.fn() },
    inventoryTransaction: { create: jest.fn() },
  };
  return {
    __esModule: true,
    default: {
      productUnit: { findMany: jest.fn() },
    },
    withTransaction: jest.fn(async (fn: any) => fn(mockTx)),
    __mockTx: mockTx,
  };
});

describe('SQL Security, Error Translation, Staff Shielding & Atomic Concurrency Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Prisma Error Translation', () => {
    it('translates P2002 unique constraint safely without leaking SQL details', () => {
      const err = { code: 'P2002', meta: { target: ['serialNumber'] } };
      expect(translatePrismaError(err)).toEqual({
        statusCode: 400,
        message: 'A product unit with this serial number already exists.',
        code: 'UNIQUE_CONSTRAINT',
      });
    });

    it('translates P2025, P2003, P2034, and pool timeout P2024 accurately', () => {
      expect(translatePrismaError({ code: 'P2025' })?.statusCode).toBe(404);
      expect(translatePrismaError({ code: 'P2003' })?.statusCode).toBe(400);
      expect(translatePrismaError({ code: 'P2034' })?.statusCode).toBe(409);
      expect(translatePrismaError({ code: 'P2024' })?.statusCode).toBe(503);
    });

    it('identifies retryable serialization/deadlock errors', () => {
      expect(isRetryableDbError({ code: 'P2034' })).toBe(true);
      expect(isRetryableDbError({ code: '40001' })).toBe(true);
      expect(isRetryableDbError({ code: '40P01' })).toBe(true);
      expect(isRetryableDbError({ code: 'P2002' })).toBe(false);
    });
  });

  describe('Pagination, Sort Allow-listing & Date Bounds (DoS / Injection Guard)', () => {
    it('clamps abusive limit & invalid page values', () => {
      expect(parsePagination({ page: '-5', limit: '999999' }, { maxLimit: 100 })).toEqual({
        page: 1,
        limit: 100,
        skip: 0,
      });
      expect(parsePagination({ page: '3', limit: '25' }, { maxLimit: 100 })).toEqual({
        page: 3,
        limit: 25,
        skip: 50,
      });
    });

    it('rejects arbitrary sort field injection and falls back to safe default', () => {
      const allowed = ['createdAt', 'name', 'sellingPrice'] as const;
      const malicious = parseSort({ sort: 'purchasePrice; DROP TABLE "User";', order: 'ASC' }, allowed, 'createdAt');
      expect(malicious.field).toBe('createdAt');
      expect(malicious.order).toBe('asc');
      expect(malicious.orderBy).toEqual({ createdAt: 'asc' });
    });

    it('ignores invalid date strings and expands YYYY-MM-DD endDate to end of day', () => {
      expect(parseDateRange('not-a-date', 'invalid')).toBeUndefined();
      const range = parseDateRange('2026-09-01', '2026-09-10');
      expect(range?.gte).toBeInstanceOf(Date);
      expect(range?.lte?.getHours()).toBe(23);
      expect(range?.lte?.getMinutes()).toBe(59);
    });
  });

  describe('HTML Escaping & PDF XSS Prevention', () => {
    it('escapes dangerous HTML tags in invoice template output', () => {
      expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
      const html = getTemplateHTML(
        'TAX INVOICE',
        { invoiceNumber: 'INV-1', grandTotal: 100 },
        [{ name: '<img src=x onerror=alert(1)>', quantity: 1, unitPrice: 100, totalPrice: 100 }],
        { name: '<script>evil()</script>' },
        { businessName: 'Safe Biz' }
      );
      expect(html).not.toContain('<script>evil()</script>');
      expect(html).not.toContain('<img src=x onerror=alert(1)>');
      expect(html).toContain('&lt;script&gt;evil()&lt;/script&gt;');
    });

    it('renders safe raster data URL signatureUrl and blocks unsafe SVG/XSS signature payloads', () => {
      const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      const safeHtml = getTemplateHTML(
        'TAX INVOICE',
        { invoiceNumber: 'INV-2', grandTotal: 500 },
        [],
        { name: 'Customer' },
        { businessName: 'Anshika Enterprises', signatureUrl: validPng }
      );
      expect(safeHtml).toContain(`src="${validPng}"`);
      expect(safeHtml).toContain('alt="Authorised Signatory"');

      const unsafeHtml = getTemplateHTML(
        'TAX INVOICE',
        { invoiceNumber: 'INV-3', grandTotal: 500 },
        [],
        { name: 'Customer' },
        { businessName: 'Anshika Enterprises', signatureUrl: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+' }
      );
      expect(unsafeHtml).not.toContain('image/svg+xml');
      expect(unsafeHtml).not.toContain('alt="Authorised Signatory"');

      const hiddenHtml = getTemplateHTML(
        'TAX INVOICE',
        { invoiceNumber: 'INV-4', grandTotal: 500 },
        [],
        { name: 'Customer' },
        { businessName: 'Anshika Enterprises', signatureUrl: validPng, showSignature: false }
      );
      expect(hiddenHtml).not.toContain('alt="Authorised Signatory"');
    });
  });

  describe('Zero-Leak Staff Shielding', () => {
    it('strips purchasePrice, purchaseInfo, and profit for staff across products, lookup, sales, and searchSerials', async () => {
      expect(shieldProductForStaff({ id: '1', purchasePrice: 950, sellingPrice: 1200 }, true).purchasePrice).toBe(0);
      expect(shieldProductForStaff({ id: '1', purchasePrice: 950, sellingPrice: 1200 }, false).purchasePrice).toBe(950);

      const lookup = shieldSerialLookupForStaff(
        { id: 'u1', purchasePrice: 5000, purchaseInfo: { supplier: 'Secret' }, product: { purchasePrice: 5000 } },
        true
      );
      expect(lookup.purchasePrice).toBeUndefined();
      expect(lookup.purchaseInfo).toBeUndefined();
      expect(lookup.product.purchasePrice).toBeUndefined();

      const sale = shieldSaleForStaff(
        { id: 's1', profit: 450, items: [{ id: 'i1', product: { purchasePrice: 900 } }] },
        true
      );
      expect(sale.profit).toBe(0);
      expect(sale.items[0].product.purchasePrice).toBeUndefined();

      (prisma.productUnit.findMany as jest.Mock).mockResolvedValue([
        { id: 'u1', serialNumber: 'SN-1', purchasePrice: 2500, product: { id: 'p1', purchasePrice: 2500 }, sale: null },
      ]);

      const staffSearch = await InventoryService.searchSerials('SN-1', true);
      expect(staffSearch[0].purchasePrice).toBeUndefined();
      expect(staffSearch[0].productId.purchasePrice).toBeUndefined();

      const adminSearch = await InventoryService.searchSerials('SN-1', false);
      expect(adminSearch[0].purchasePrice).toBe(2500);
    });
  });

  describe('Atomic Stock Out Concurrency Protection', () => {
    it('uses conditional gte updateMany instead of vulnerable read-then-write and rejects when count === 0', async () => {
      const { __mockTx } = require('../../src/core/database/prisma');
      __mockTx.product.findUnique.mockResolvedValue({ id: 'p1', trackSerials: false });
      __mockTx.inventory.updateMany.mockResolvedValue({ count: 0 });

      await expect(InventoryService.stockOut('p1', { quantity: 5 })).rejects.toThrow(BadRequestError);
      expect(__mockTx.inventory.updateMany).toHaveBeenCalledWith({
        where: { productId: 'p1', quantity: { gte: 5 } },
        data: { quantity: { decrement: 5 } },
      });
    });

    it('rejects duplicate serial numbers in stockOut payload before querying DB updates', async () => {
      const { __mockTx } = require('../../src/core/database/prisma');
      __mockTx.product.findUnique.mockResolvedValue({ id: 'p1', trackSerials: true });

      await expect(
        InventoryService.stockOut('p1', { serialNumbers: ['SN-1', 'SN-1'] })
      ).rejects.toThrow('Duplicate serial numbers');
      expect(__mockTx.productUnit.updateMany).not.toHaveBeenCalled();
    });
  });
});
