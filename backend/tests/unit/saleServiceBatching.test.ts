/// <reference types="jest" />

import { SaleService } from '../../src/modules/sales/sale.service';
import { BadRequestError } from '../../src/core/database/errors';

jest.mock('../../src/core/cache/cacheService', () => ({
  __esModule: true,
  default: {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    getOrSet: jest.fn((_t: string, _k: string, loader: () => Promise<any>) => loader()),
    invalidateTags: jest.fn().mockResolvedValue(undefined),
    del: jest.fn().mockResolvedValue(undefined),
    delPattern: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('../../src/shared/utils/sequence', () => ({
  buildFinancialYearPrefix: jest.fn(() => 'INV/26-27/'),
  getNextSequenceNumber: jest.fn().mockResolvedValue(1),
}));

const mockTx = {
  product: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  customer: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  productUnit: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    createMany: jest.fn(),
    updateMany: jest.fn(),
  },
  inventory: {
    findMany: jest.fn(),
    updateMany: jest.fn(),
    upsert: jest.fn(),
  },
  inventoryTransaction: {
    createMany: jest.fn(),
  },
  sale: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  saleItem: {
    createMany: jest.fn(),
  },
  saleService: {
    createMany: jest.fn(),
  },
  salePayment: {
    createMany: jest.fn(),
  },
  payment: {
    createMany: jest.fn(),
  },
};

jest.mock('../../src/core/database/prisma', () => ({
  __esModule: true,
  default: {},
  withTransaction: jest.fn(async (fn: any) => fn(mockTx)),
}));

describe('SaleService Batching & N+1 Elimination Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('batches product, unit, item, and payment queries in O(1) calls without N+1 loops', async () => {
    mockTx.product.findMany.mockResolvedValue([
      {
        id: 'prod-1',
        trackSerials: true,
        gstRate: 0,
        isGstInclusive: true,
        purchasePrice: 4000,
        sellingPrice: 5000,
        hsnCode: '8507',
        unit: 'PC',
        wattage: 0,
      },
      {
        id: 'prod-2',
        trackSerials: false,
        gstRate: 0,
        isGstInclusive: true,
        purchasePrice: 100,
        sellingPrice: 150,
        hsnCode: '8544',
        unit: 'MTR',
        wattage: 0,
      },
    ]);

    mockTx.customer.findFirst.mockResolvedValue({
      id: 'cust-1',
      creditLimit: null,
      outstandingBalance: 0,
    });

    mockTx.productUnit.findMany.mockResolvedValue([
      { serialNumber: 'SN-101', status: 'IN_STOCK', sale: null },
      { serialNumber: 'SN-102', status: 'IN_STOCK', sale: null },
    ]);

    mockTx.inventory.findMany.mockResolvedValue([{ productId: 'prod-2', quantity: 50 }]);
    mockTx.sale.create.mockResolvedValue({ id: 'sale-1', invoiceNumber: 'INV/26-27/0001' });
    mockTx.productUnit.updateMany.mockResolvedValue({ count: 2 });
    mockTx.inventory.updateMany.mockResolvedValue({ count: 1 });

    await SaleService.createSale({
      customerId: 'cust-1',
      invoiceType: 'COMPOSITION',
      documentType: 'BILL_OF_SUPPLY',
      items: [
        {
          productId: 'prod-1',
          quantity: 3,
          unitPrice: 5000,
          taxableUnitPrice: 5000,
          taxableTotalPrice: 15000,
          totalPrice: 15000,
          gstRate: 0,
          cgstAmount: 0,
          sgstAmount: 0,
          igstAmount: 0,
          wattage: 0,
          serialNumbers: ['SN-101', 'SN-102', 'SN-NEW-103'],
        },
        {
          productId: 'prod-2',
          quantity: 10,
          unitPrice: 150,
          taxableUnitPrice: 150,
          taxableTotalPrice: 1500,
          totalPrice: 1500,
          gstRate: 0,
          cgstAmount: 0,
          sgstAmount: 0,
          igstAmount: 0,
          wattage: 0,
        },
      ],
      subtotal: 16500,
      discount: 0,
      taxableAmount: 16500,
      taxRate: 0,
      taxAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      roundOff: 0,
      grandTotal: 16500,
      payments: [
        { paymentMode: 'CASH', amount: 10000 },
        { paymentMode: 'UPI', amount: 6500 },
      ],
      allowQuickInward: true,
    });

    // Zero N+1 findUnique calls
    expect(mockTx.product.findUnique).not.toHaveBeenCalled();
    expect(mockTx.productUnit.findUnique).not.toHaveBeenCalled();

    // Preloaded in single batch calls
    expect(mockTx.product.findMany).toHaveBeenCalledTimes(1);
    expect(mockTx.productUnit.findMany).toHaveBeenCalledTimes(1);
    expect(mockTx.saleItem.createMany).toHaveBeenCalledTimes(1);
    expect(mockTx.productUnit.createMany).toHaveBeenCalledTimes(1);
    expect(mockTx.salePayment.createMany).toHaveBeenCalledTimes(1);
    expect(mockTx.payment.createMany).toHaveBeenCalledTimes(1);

    // Atomic conditional stock decrement for non-serialized product
    expect(mockTx.inventory.updateMany).toHaveBeenCalledWith({
      where: { productId: 'prod-2', quantity: { gte: 10 } },
      data: { quantity: { decrement: 10 } },
    });
  });

  it('rejects duplicate serial numbers within the same invoice payload', async () => {
    mockTx.product.findMany.mockResolvedValue([
      { id: 'prod-1', trackSerials: true, gstRate: 0, isGstInclusive: true, wattage: 0 },
    ]);
    mockTx.customer.findFirst.mockResolvedValue({
      id: 'cust-1',
      creditLimit: null,
      outstandingBalance: 0,
    });
    mockTx.productUnit.findMany.mockResolvedValue([
      { serialNumber: 'SN-DUP', status: 'IN_STOCK', sale: null },
    ]);
    mockTx.inventory.findMany.mockResolvedValue([]);
    mockTx.sale.create.mockResolvedValue({ id: 'sale-dup', invoiceNumber: 'INV/26-27/0002' });

    await expect(
      SaleService.createSale({
        customerId: 'cust-1',
        invoiceType: 'COMPOSITION',
        items: [
          {
            productId: 'prod-1',
            quantity: 2,
            unitPrice: 1000,
            taxableUnitPrice: 1000,
            taxableTotalPrice: 2000,
            totalPrice: 2000,
            gstRate: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            igstAmount: 0,
            wattage: 0,
            serialNumbers: ['SN-DUP', 'SN-DUP'],
          },
        ],
        subtotal: 2000,
        discount: 0,
        taxableAmount: 2000,
        taxRate: 0,
        taxAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        roundOff: 0,
        grandTotal: 2000,
      })
    ).rejects.toThrow(BadRequestError);
  });

  it('prevents double-deletion of already cancelled/soft-deleted sales', async () => {
    mockTx.sale.findFirst.mockResolvedValue(null);
    await expect(SaleService.deleteSale('already-deleted-sale')).rejects.toThrow('Sale not found');
  });

  it('does not trigger false payload tampering on 17-item combos with high-wattage solar panels', async () => {
    const comboId = 'combo-1797924336142';
    const itemsSpec = [
      { id: 'p1', qty: 3, w: 0 },
      { id: 'p2', qty: 4, w: 0 },
      { id: 'p3', qty: 2, w: 0 },
      { id: 'p4', qty: 2, w: 0 },
      { id: 'p5', qty: 8, w: 0 },
      { id: 'p6', qty: 8, w: 0 },
      { id: 'p7', qty: 10, w: 0 },
      { id: 'p8', qty: 40, w: 0 },
      { id: 'p9', qty: 25, w: 0 },
      { id: 'p10', qty: 26, w: 0 },
      { id: 'p11', qty: 1, w: 0 },
      { id: 'p12', qty: 3, w: 0 },
      { id: 'p13', qty: 1, w: 0 },
      { id: 'p14', qty: 5, w: 0 },
      { id: 'p15', qty: 3, w: 0 },
      { id: 'p16', qty: 1, w: 0 },
      { id: 'p17-panel', qty: 6, w: 595 },
    ];

    mockTx.product.findMany.mockResolvedValue(
      itemsSpec.map((it) => ({
        id: it.id,
        name: it.id,
        trackSerials: false,
        gstRate: 18,
        isGstInclusive: true,
        sellingPrice: 0,
        wattage: it.w,
        unit: 'PC',
        hsnCode: null,
      }))
    );
    mockTx.customer.findFirst.mockResolvedValue({
      id: 'cust-combo',
      creditLimit: null,
      outstandingBalance: 0,
    });
    mockTx.productUnit.findMany.mockResolvedValue([]);
    mockTx.inventory.findMany.mockResolvedValue(
      itemsSpec.map((it) => ({ productId: it.id, quantity: 100 }))
    );
    mockTx.inventory.updateMany.mockResolvedValue({ count: 1 });
    mockTx.inventoryTransaction.createMany.mockResolvedValue({ count: 17 });
    mockTx.saleItem.createMany.mockResolvedValue({ count: 17 });
    mockTx.sale.create.mockImplementation(async ({ data }: any) => ({
      id: 'sale-combo-ok',
      invoiceNumber: data.invoiceNumber,
      grandTotal: data.grandTotal,
      subtotal: data.subtotal,
    }));

    const created = await SaleService.createSale({
      customerId: 'cust-combo',
      invoiceType: 'COMPOSITION',
      comboGroups: [{ internalId: comboId, name: 'Combo Package', totalPrice: 173500, isGstInclusive: true }],
      items: itemsSpec.map((it) => ({
        productId: it.id,
        quantity: it.qty,
        unitPrice: 0,
        taxableUnitPrice: 0,
        taxableTotalPrice: 0,
        totalPrice: 0,
        gstRate: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        wattage: it.w,
        serialNumbers: [],
        comboGroupId: comboId,
      })),
      subtotal: 173500,
      discount: 0,
      taxableAmount: 173500,
      taxRate: 0,
      taxAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      roundOff: 0,
      grandTotal: 173500,
    });

    expect(created.grandTotal).toBe(173500);
    expect(created.subtotal).toBe(173500);
  });
});
