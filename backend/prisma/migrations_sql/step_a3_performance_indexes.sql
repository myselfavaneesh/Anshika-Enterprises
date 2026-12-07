-- Performance & N+1 / Join Index Hardening (Idempotent)
-- Safe to run on an existing PostgreSQL database via `CREATE INDEX IF NOT EXISTS`.

CREATE INDEX IF NOT EXISTS "ProductUnit_saleItemId_idx" ON "ProductUnit" ("saleItemId");
CREATE INDEX IF NOT EXISTS "ProductUnit_purchaseItemId_idx" ON "ProductUnit" ("purchaseItemId");
CREATE INDEX IF NOT EXISTS "ProductUnit_supplierId_idx" ON "ProductUnit" ("supplierId");

CREATE INDEX IF NOT EXISTS "Sale_deletedAt_createdAt_idx" ON "Sale" ("deletedAt", "createdAt");
CREATE INDEX IF NOT EXISTS "Purchase_deletedAt_createdAt_idx" ON "Purchase" ("deletedAt", "createdAt");
CREATE INDEX IF NOT EXISTS "Payment_deletedAt_entity_idx" ON "Payment" ("deletedAt", "entityType", "entityId");

CREATE INDEX IF NOT EXISTS "LoginHistory_userId_createdAt_idx" ON "LoginHistory" ("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "PurchaseOrder_supplierId_idx" ON "PurchaseOrder" ("supplierId");
CREATE INDEX IF NOT EXISTS "PurchaseOrderItem_poId_idx" ON "PurchaseOrderItem" ("poId");
CREATE INDEX IF NOT EXISTS "PurchaseOrderItem_productId_idx" ON "PurchaseOrderItem" ("productId");

CREATE INDEX IF NOT EXISTS "StockTransfer_fromWarehouseId_idx" ON "StockTransfer" ("fromWarehouseId");
CREATE INDEX IF NOT EXISTS "StockTransfer_toWarehouseId_idx" ON "StockTransfer" ("toWarehouseId");
CREATE INDEX IF NOT EXISTS "StockTransferItem_transferId_idx" ON "StockTransferItem" ("transferId");
CREATE INDEX IF NOT EXISTS "StockTransferItem_productUnitId_idx" ON "StockTransferItem" ("productUnitId");

CREATE INDEX IF NOT EXISTS "InventoryAudit_warehouseId_idx" ON "InventoryAudit" ("warehouseId");
CREATE INDEX IF NOT EXISTS "InventoryAuditItem_auditId_idx" ON "InventoryAuditItem" ("auditId");
CREATE INDEX IF NOT EXISTS "InventoryAuditItem_productId_idx" ON "InventoryAuditItem" ("productId");
