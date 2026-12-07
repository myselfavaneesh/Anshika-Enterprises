import { Loader2, Trash2, X } from 'lucide-react';
import { BarcodeScanner } from '../../components/BarcodeScanner';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { PurchaseFormController } from '../../controllers/usePurchaseFormController';

export function PurchaseFormView({ ctrl }: { ctrl: PurchaseFormController }) {
  const activeProduct = ctrl.products.find((p) => getEntityId(p) === ctrl.selectedProductId);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">
          {ctrl.mode === 'edit' ? 'Edit Purchase' : 'New Purchase'}
        </h2>
        <Button variant="outline" onClick={ctrl.goBack}>
          Cancel
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Supplier & Invoice Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Supplier</label>
                  <input
                    type="text"
                    list="suppliers-list"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Search supplier..."
                    value={ctrl.supplierSearch}
                    onChange={(e) => ctrl.setSupplierSearch(e.target.value)}
                  />
                  <datalist id="suppliers-list">
                    {ctrl.suppliers.map((s) => (
                      <option key={getEntityId(s)} value={`${s.name} (${s.phone || ''})`} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Purchase Invoice Number</label>
                  <Input
                    placeholder="e.g. INV-1024"
                    value={ctrl.purchaseInvoiceNumber}
                    onChange={(e) => ctrl.setPurchaseInvoiceNumber(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Add Products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Scan or Search Product</label>
                <input
                  id="purchase-product-input"
                  type="text"
                  list="products-list"
                  className="flex h-12 w-full rounded-md border-2 border-primary/20 bg-background px-3 py-2 text-lg focus-visible:border-primary focus-visible:outline-none"
                  placeholder="Barcode or Product Name..."
                  value={ctrl.productSearch}
                  onChange={(e) => ctrl.setProductSearch(e.target.value)}
                  autoFocus
                />
                <datalist id="products-list">
                  {ctrl.products.map((p) => (
                    <option key={getEntityId(p)} value={p.sku ? `${p.name} (${p.sku})` : p.name} />
                  ))}
                </datalist>
              </div>

              <div className="rounded-md border mt-4 overflow-x-auto">
                <Table className="min-w-[600px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Unit Price (₹)</TableHead>
                      <TableHead className="text-right">Total (₹)</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ctrl.cart.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-slate-500 py-6">
                          No items added yet
                        </TableCell>
                      </TableRow>
                    ) : (
                      ctrl.cart.map((item) => (
                        <TableRow key={item.productId}>
                          <TableCell>
                            <div className="font-medium">{item.name}</div>
                            {item.serialNumbers.length > 0 && (
                              <div className="text-xs text-slate-500">
                                SN: {item.serialNumbers.length} items
                              </div>
                            )}
                          </TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              className="w-24 h-8"
                              value={item.unitPrice || ''}
                              onChange={(e) =>
                                ctrl.updateItemPrice(item.productId, parseFloat(e.target.value) || 0)
                              }
                            />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {item.totalPrice.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-500"
                              onClick={() => ctrl.removeFromCart(item.productId)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Summary & Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>₹{ctrl.totals.subtotal.toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span>Discount (₹)</span>
                <Input
                  type="number"
                  min={0}
                  className="w-24 h-8 text-right"
                  value={ctrl.discount}
                  onChange={(e) => ctrl.setDiscount(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span>Tax Rate (%)</span>
                <Input
                  type="number"
                  min={0}
                  className="w-24 h-8 text-right"
                  value={ctrl.taxRate}
                  onChange={(e) => ctrl.setTaxRate(e.target.value)}
                />
              </div>

              <div className="text-xs text-slate-500 space-y-1 border-t pt-2">
                <div className="flex justify-between">
                  <span>Taxable Value</span>
                  <span>₹{ctrl.totals.taxableAmount.toFixed(2)}</span>
                </div>
                {ctrl.totals.isInterState ? (
                  <div className="flex justify-between">
                    <span>IGST</span>
                    <span>₹{ctrl.totals.igstAmount.toFixed(2)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span>CGST</span>
                      <span>₹{ctrl.totals.cgstAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST</span>
                      <span>₹{ctrl.totals.sgstAmount.toFixed(2)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>Grand Total</span>
                <span className="text-primary">₹{ctrl.totals.grandTotal.toFixed(2)}</span>
              </div>

              <div className="space-y-2 pt-2 border-t">
                <div className="space-y-1">
                  <label className="text-xs font-medium">Payment Mode</label>
                  <select
                    className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                    value={ctrl.paymentMode}
                    onChange={(e) => ctrl.setPaymentMode(e.target.value)}
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Amount Paid (₹)</label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0.00"
                    value={ctrl.amountPaid}
                    onChange={(e) => ctrl.setAmountPaid(e.target.value)}
                  />
                </div>

                <div className="flex justify-between text-sm pt-1">
                  <span>Balance Due:</span>
                  <span className="font-bold text-red-500">
                    ₹{Math.max(0, ctrl.totals.grandTotal - (parseFloat(ctrl.amountPaid) || 0)).toFixed(2)}
                  </span>
                </div>

                <Button
                  className="w-full h-12 text-lg"
                  size="lg"
                  onClick={ctrl.handleSubmit}
                  disabled={
                    ctrl.isSubmitting ||
                    ctrl.cart.length === 0 ||
                    !ctrl.selectedSupplierId ||
                    !ctrl.purchaseInvoiceNumber
                  }
                >
                  {ctrl.isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing...
                    </>
                  ) : ctrl.mode === 'edit' ? (
                    'Update Purchase'
                  ) : (
                    'Complete Purchase'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Serial Number Dialog */}
      <Dialog open={ctrl.isSerialsDialogOpen} onOpenChange={ctrl.setIsSerialsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Scan/Enter Incoming Serial Numbers</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-slate-500">
              Product:{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activeProduct?.name}
              </span>
            </div>

            <BarcodeScanner onScan={ctrl.handleSerialScan} />

            <div className="space-y-2">
              <label className="text-sm font-medium">Or type serial and press Enter</label>
              <Input
                value={ctrl.serialInput}
                onChange={(e) => ctrl.setSerialInput(e.target.value)}
                onKeyDown={ctrl.handleManualSerialAdd}
                placeholder="Serial number..."
              />
            </div>

            <div className="border rounded-md p-3 min-h-[100px] max-h-[200px] overflow-y-auto space-y-2 bg-slate-50 dark:bg-slate-900">
              {ctrl.selectedSerials.length === 0 ? (
                <div className="text-sm text-slate-400 text-center py-4">No serials added yet</div>
              ) : (
                ctrl.selectedSerials.map((serial) => (
                  <div
                    key={serial}
                    className="flex items-center justify-between bg-white dark:bg-slate-950 p-2 rounded border text-sm"
                  >
                    <span className="font-mono">{serial}</span>
                    <button
                      onClick={() => ctrl.removeSerial(serial)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="text-sm font-medium flex justify-between">
              <span>Total Quantity:</span>
              <span className="text-primary">{ctrl.selectedSerials.length}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => ctrl.setIsSerialsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={ctrl.addToCart} disabled={ctrl.selectedSerials.length === 0}>
              Add to Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={ctrl.isQuantityDialogOpen} onOpenChange={ctrl.setIsQuantityDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Enter Quantity</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium mb-2 block">Quantity</label>
            <Input
              type="number"
              min="1"
              value={ctrl.selectedQuantity}
              onChange={(e) => ctrl.setSelectedQuantity(e.target.value)}
              className="text-lg"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  ctrl.addToCart();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button onClick={ctrl.addToCart} size="lg" className="w-full">
              Confirm & Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
