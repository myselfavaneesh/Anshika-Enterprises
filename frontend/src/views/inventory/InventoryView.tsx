import { Edit, List, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import { BarcodeScanner } from '../../components/BarcodeScanner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { EmptyState } from '../../components/ui/empty-state';
import { Input } from '../../components/ui/input';
import { TablePagination } from '../../components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { InventoryController } from '../../controllers/useInventoryController';

export function InventoryView({ ctrl }: { ctrl: InventoryController }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Inventory Management</h2>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col sm:flex-row flex-1 w-full gap-3 sm:items-center">
          <div className="flex flex-1 items-center gap-2 bg-white dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-800 px-3 py-1.5 shadow-sm w-full sm:min-w-[260px] sm:max-w-md">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              placeholder="Search inventory by product name or SKU..."
              className="flex-1 bg-transparent border-0 outline-none text-sm p-0.5 placeholder-slate-400 focus:ring-0 focus:ring-offset-0"
              value={ctrl.searchTerm}
              onChange={(e) => ctrl.setSearchTerm(e.target.value)}
            />
            {ctrl.searchTerm && (
              <button onClick={() => ctrl.setSearchTerm('')} className="text-slate-400 hover:text-slate-600">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-52 shrink-0">
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm"
              value={ctrl.selectedCategoryFilter}
              onChange={(e) => ctrl.setSelectedCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {ctrl.categories.map((c) => {
                const cid = getEntityId(c);
                return (
                  <option key={cid} value={cid}>
                    {c.name}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="w-full sm:w-52 shrink-0">
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm"
              value={ctrl.stockStatusFilter}
              onChange={(e) => ctrl.setStockStatusFilter(e.target.value)}
            >
              <option value="ALL">All Stock Statuses</option>
              <option value="LOW">Low Stock Only</option>
              <option value="OUT">Out of Stock Only</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-md border bg-white dark:bg-slate-950 shadow-sm overflow-x-auto">
        <Table className="min-w-[800px]">
          <TableHeader className="sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur z-10 border-b border-slate-200 dark:border-slate-800">
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Product Name</TableHead>
              <TableHead className="text-right">Current Stock</TableHead>
              <TableHead className="text-right">Last Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ctrl.isLoading ? (
              Array.from({ length: ctrl.limit }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  <TableCell><div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell className="text-right"><div className="h-4 w-8 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                  <TableCell className="text-right"><div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                  <TableCell className="text-right"><div className="h-8 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : ctrl.inventory.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="p-0">
                  <EmptyState
                    title="No inventory records found"
                    hinglish="Koi inventory record nahi mila"
                    subtitle="Inward stock via purchases or quick inventory stock-in."
                    actionLabel="+ Stock In"
                    onAction={() => ctrl.setIsOpenStockIn(true)}
                    className="border-0 bg-transparent py-12"
                  />
                </TableCell>
              </TableRow>
            ) : (
              ctrl.inventory.map((inv) => {
                const invId = getEntityId(inv);
                return (
                  <TableRow key={invId}>
                    <TableCell className="font-medium">{inv.productId?.sku}</TableCell>
                    <TableCell>{inv.productId?.name}</TableCell>
                    <TableCell className="text-right font-bold">
                      <span
                        className={
                          inv.quantity <= inv.productId?.lowStockThreshold ? 'text-red-500' : ''
                        }
                      >
                        {inv.quantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {new Date(inv.updatedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right flex justify-end gap-2">
                      {inv.productId?.trackSerials && (
                        <Button variant="outline" size="sm" onClick={() => ctrl.openSerials(inv)}>
                          <List className="mr-2 h-4 w-4" /> Serials
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          ctrl.setSelectedProduct(inv);
                          ctrl.setIsOpenStockIn(true);
                        }}
                      >
                        <Plus className="mr-2 h-4 w-4" /> In
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          ctrl.setSelectedProduct(inv);
                          ctrl.setIsOpenStockOut(true);
                        }}
                      >
                        <Minus className="mr-2 h-4 w-4" /> Out
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        currentPage={ctrl.page}
        totalPages={ctrl.totalPages}
        totalRecords={ctrl.totalRecords}
        limit={ctrl.limit}
        onPageChange={(p) => ctrl.setPage(p)}
        onLimitChange={(l) => {
          ctrl.setLimit(l);
          ctrl.setPage(1);
        }}
      />

      {/* Stock In Dialog */}
      <Dialog open={ctrl.isOpenStockIn} onOpenChange={ctrl.setIsOpenStockIn}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stock In — {ctrl.selectedProduct?.productId?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={ctrl.handleStockIn} className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Purchase Invoice Number</label>
              <Input
                required
                list="recent-purchases"
                value={ctrl.stockInForm.purchaseInvoiceNumber}
                onChange={(e) =>
                  ctrl.setStockInForm({
                    ...ctrl.stockInForm,
                    purchaseInvoiceNumber: e.target.value,
                  })
                }
                placeholder="Type or select recent..."
              />
              {ctrl.canViewProfit && (
                <datalist id="recent-purchases">
                  {ctrl.recentPurchases.map((p) => (
                    <option key={getEntityId(p)} value={p.purchaseInvoiceNumber}>
                      {p.supplierId?.name
                        ? `${p.supplierId.name} - ${new Date(p.createdAt).toLocaleDateString()}`
                        : ''}
                    </option>
                  ))}
                </datalist>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Supplier Name</label>
              <Select
                value={ctrl.stockInForm.supplierName}
                onValueChange={(val) =>
                  ctrl.setStockInForm({ ...ctrl.stockInForm, supplierName: val })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Supplier" />
                </SelectTrigger>
                <SelectContent>
                  {ctrl.suppliers.map((supplier) => (
                    <SelectItem key={getEntityId(supplier)} value={supplier.name}>
                      {supplier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="isFOC"
                checked={ctrl.stockInForm.isFOC}
                onChange={(e) =>
                  ctrl.setStockInForm({ ...ctrl.stockInForm, isFOC: e.target.checked })
                }
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="isFOC" className="text-sm font-medium">
                F.O.C (Free of Cost)
              </label>
            </div>
            {!ctrl.stockInForm.isFOC && ctrl.canViewProfit && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Purchase Price (₹, Per Unit)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={ctrl.stockInForm.purchasePrice}
                  onChange={(e) =>
                    ctrl.setStockInForm({ ...ctrl.stockInForm, purchasePrice: e.target.value })
                  }
                />
              </div>
            )}
            {ctrl.selectedProduct?.productId?.trackSerials ? (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Serial Numbers (comma or newline separated)
                </label>
                <textarea
                  required
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={ctrl.stockInForm.serialNumbers}
                  onChange={(e) =>
                    ctrl.setStockInForm({ ...ctrl.stockInForm, serialNumbers: e.target.value })
                  }
                  placeholder="SN001, SN002, SN003..."
                />
                <BarcodeScanner
                  onScan={ctrl.appendScanToStockIn}
                  buttonText="Scan Serial Numbers (Camera)"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantity to Stock In</label>
                <Input
                  type="number"
                  required
                  min="1"
                  value={ctrl.stockInForm.quantity}
                  onChange={(e) =>
                    ctrl.setStockInForm({ ...ctrl.stockInForm, quantity: e.target.value })
                  }
                  placeholder="e.g. 10"
                />
              </div>
            )}
            <Button type="submit" className="w-full">
              Confirm Stock In
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Stock Out Dialog */}
      <Dialog open={ctrl.isOpenStockOut} onOpenChange={ctrl.setIsOpenStockOut}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stock Out — Remove Stock (Damage/Loss)</DialogTitle>
          </DialogHeader>
          <form onSubmit={ctrl.handleStockOut} className="space-y-4 pt-4">
            {ctrl.selectedProduct?.productId?.trackSerials ? (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Serial Numbers to Remove (comma or newline separated)
                </label>
                <textarea
                  required
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={ctrl.stockOutForm.serialNumbers}
                  onChange={(e) =>
                    ctrl.setStockOutForm({ ...ctrl.stockOutForm, serialNumbers: e.target.value })
                  }
                  placeholder="SN001, SN002..."
                />
                <BarcodeScanner
                  onScan={ctrl.appendScanToStockOut}
                  buttonText="Scan Serial Numbers (Camera)"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantity to Remove</label>
                <Input
                  type="number"
                  required
                  min="1"
                  max={ctrl.selectedProduct?.quantity || 1}
                  value={ctrl.stockOutForm.quantity}
                  onChange={(e) =>
                    ctrl.setStockOutForm({ ...ctrl.stockOutForm, quantity: e.target.value })
                  }
                  placeholder="e.g. 5"
                />
              </div>
            )}
            <Button type="submit" variant="destructive" className="w-full">
              Confirm Stock Out
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Serials Dialog */}
      <Dialog open={ctrl.isOpenSerials} onOpenChange={ctrl.setIsOpenSerials}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>Serial Numbers History</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Serial Number</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Origin Invoice</TableHead>
                  <TableHead>Supplier</TableHead>
                  {ctrl.canViewProfit && <TableHead className="text-right">Purchase Price</TableHead>}
                  <TableHead className="text-right">Sale Price</TableHead>
                  {ctrl.canViewProfit && <TableHead className="text-right">Profit</TableHead>}
                  {ctrl.canViewProfit && <TableHead className="text-right">Profit (Before Tax)</TableHead>}
                  <TableHead className="text-right">Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ctrl.selectedProductSerials.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center">
                      No serial numbers found.
                    </TableCell>
                  </TableRow>
                ) : (
                  ctrl.selectedProductSerials.map((s) => {
                    const sid = getEntityId(s);
                    const purchasePrice = s.purchasePrice || 0;
                    const salePrice = s.saleItem?.unitPrice || 0;
                    const taxableSalePrice = s.saleItem?.taxableUnitPrice || 0;
                    const profit = s.status === 'SOLD' ? salePrice - purchasePrice : null;
                    const profitBeforeTax =
                      s.status === 'SOLD' ? taxableSalePrice - purchasePrice : null;

                    return (
                      <TableRow key={sid}>
                        <TableCell className="font-medium">{s.serialNumber}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              s.status === 'IN_STOCK'
                                ? 'default'
                                : s.status === 'SOLD'
                                ? 'secondary'
                                : 'destructive'
                            }
                          >
                            {s.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{s.purchaseInvoiceNumber || '-'}</TableCell>
                        <TableCell>{s.supplierName || '-'}</TableCell>
                        {ctrl.canViewProfit && (
                          <TableCell className="text-right">
                            {purchasePrice > 0 ? `₹${purchasePrice.toFixed(2)}` : '-'}
                          </TableCell>
                        )}
                        <TableCell className="text-right">
                          {s.status === 'SOLD' && salePrice > 0 ? `₹${salePrice.toFixed(2)}` : '-'}
                        </TableCell>
                        {ctrl.canViewProfit && (
                          <TableCell className="text-right font-medium">
                            {profit !== null ? (
                              <span
                                className={
                                  profit > 0 ? 'text-green-600' : profit < 0 ? 'text-red-600' : ''
                                }
                              >
                                {profit > 0 ? '+₹' : profit < 0 ? '-₹' : '₹'}
                                {Math.abs(profit).toFixed(2)}
                              </span>
                            ) : (
                              '-'
                            )}
                          </TableCell>
                        )}
                        {ctrl.canViewProfit && (
                          <TableCell className="text-right font-medium">
                            {profitBeforeTax !== null ? (
                              <span
                                className={
                                  profitBeforeTax > 0
                                    ? 'text-green-600'
                                    : profitBeforeTax < 0
                                    ? 'text-red-600'
                                    : ''
                                }
                              >
                                {profitBeforeTax > 0 ? '+₹' : profitBeforeTax < 0 ? '-₹' : '₹'}
                                {Math.abs(profitBeforeTax).toFixed(2)}
                              </span>
                            ) : (
                              '-'
                            )}
                          </TableCell>
                        )}
                        <TableCell className="text-right">
                          {new Date(s.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => ctrl.handleEditSerial(s)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => ctrl.handleDeleteSerial(sid, s.status)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Serial Dialog */}
      <Dialog open={ctrl.isOpenEditSerial} onOpenChange={ctrl.setIsOpenEditSerial}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Serial Number</DialogTitle>
          </DialogHeader>
          {ctrl.editSerialForm && (
            <form onSubmit={ctrl.handleUpdateSerial} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Serial Number</label>
                <Input
                  required
                  value={ctrl.editSerialForm.serialNumber}
                  onChange={(e) =>
                    ctrl.setEditSerialForm({
                      ...ctrl.editSerialForm!,
                      serialNumber: e.target.value,
                    })
                  }
                />
              </div>
              {ctrl.canViewProfit && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Purchase Price (₹)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={ctrl.editSerialForm.purchasePrice}
                    onChange={(e) =>
                      ctrl.setEditSerialForm({
                        ...ctrl.editSerialForm!,
                        purchasePrice: e.target.value,
                      })
                    }
                  />
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select
                  value={ctrl.editSerialForm.status}
                  onValueChange={(val) =>
                    ctrl.setEditSerialForm({ ...ctrl.editSerialForm!, status: val })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN_STOCK">IN_STOCK</SelectItem>
                    <SelectItem value="DEFECTIVE">DEFECTIVE</SelectItem>
                    <SelectItem value="SOLD">SOLD</SelectItem>
                    <SelectItem value="RETURNED">RETURNED</SelectItem>
                    <SelectItem value="DAMAGED">DAMAGED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full">
                Update Serial
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
