import { Express } from 'express';
import authRoutes from './auth/auth.routes';
import staffRoutes from './staff/staff.routes';
import businessProfileRoutes from './settings/businessProfile.routes';
import categoryRoutes from './catalog/category.routes';
import productRoutes from './catalog/product.routes';
import inventoryRoutes from './inventory/inventory.routes';
import warehouseRoutes from './inventory/warehouse.routes';
import inventoryAuditRoutes from './inventory/audit.routes';
import customerRoutes from './parties/customer.routes';
import supplierRoutes from './parties/supplier.routes';
import paymentRoutes from './parties/payment.routes';
import saleRoutes from './sales/sale.routes';
import purchaseRoutes from './purchases/purchase.routes';
import purchaseOrderRoutes from './purchases/purchaseOrder.routes';
import quotationRoutes from './quotations/quotation.routes';
import expenseRoutes from './expenses/expense.routes';
import dashboardRoutes from './analytics/dashboard.routes';
import reportsRoutes from './analytics/reports.routes';
import publicRoutes from './documents/public.routes';

/**
 * Registers all Modern Modular Monolith bounded-context HTTP routers.
 */
export function registerModules(app: Express): void {
  app.use('/api/auth', authRoutes);
  app.use('/api/staff', staffRoutes);
  app.use('/api/settings', businessProfileRoutes);

  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);

  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/warehouses', warehouseRoutes);
  app.use('/api/inventory-audits', inventoryAuditRoutes);

  app.use('/api/customers', customerRoutes);
  app.use('/api/suppliers', supplierRoutes);
  app.use('/api/payments', paymentRoutes);

  app.use('/api/sales', saleRoutes);

  app.use('/api/purchases', purchaseRoutes);
  app.use('/api/purchase-orders', purchaseOrderRoutes);

  app.use('/api/quotations', quotationRoutes);
  app.use('/api/expenses', expenseRoutes);

  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/reports', reportsRoutes);

  app.use('/api/public', publicRoutes);
}
