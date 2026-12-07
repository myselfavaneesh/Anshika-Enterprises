import { Loader2, Plus, Search } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { formatCurrency, getEntityId } from '../../core/utils/formatters';
import type { SaleFormController } from '../../controllers/useSaleFormController';

export function PosDialogs({ ctrl }: { ctrl: SaleFormController }) {
  const toggleSerial = (serial: string) => {
    ctrl.setChosenSerials((prev) =>
      prev.includes(serial) ? prev.filter((s) => s !== serial) : [...prev, serial]
    );
  };

  const selectedQuickInwardProduct = ctrl.products.find(
    (p) => getEntityId(p) === ctrl.quickInwardProductId
  );

  return (
    <>
      {/* Serial Picker Dialog */}
      <Dialog
        open={Boolean(ctrl.selectedProductForSerials)}
        onOpenChange={(open) => !open && ctrl.setSelectedProductForSerials(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Select Serial Numbers — {ctrl.selectedProductForSerials?.name}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Filter serial numbers..."
                className="pl-9"
                value={ctrl.serialSearchTerm}
                onChange={(e) => ctrl.setSerialSearchTerm(e.target.value)}
              />
            </div>

            <div className="max-h-52 overflow-y-auto border rounded-xl divide-y dark:border-slate-800">
              {ctrl.loadingSerials ? (
                <div className="p-6 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading serials...
                </div>
              ) : ctrl.filteredSerials.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No IN_STOCK serials available. Use Quick Stock-In below if needed.
                </div>
              ) : (
                ctrl.filteredSerials.map((unit) => {
                  const checked = ctrl.chosenSerials.includes(unit.serialNumber);
                  return (
                    <label
                      key={unit.serialNumber}
                      className="flex items-center justify-between px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSerial(unit.serialNumber)}
                        />
                        <span className="font-mono text-xs font-medium">{unit.serialNumber}</span>
                      </div>
                      <span className="text-[11px] text-emerald-600 font-semibold">{unit.status}</span>
                    </label>
                  );
                })
              )}
            </div>

            {ctrl.mode === 'create' && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Quick Inward Serials (comma or newline separated)
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="SN-1001, SN-1002"
                    value={ctrl.quickSerialInput}
                    onChange={(e) => ctrl.setQuickSerialInput(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={ctrl.quickSerialLoading}
                    onClick={ctrl.handleQuickAddSerialInDialog}
                  >
                    {ctrl.quickSerialLoading ? 'Adding...' : 'Stock In'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <span className="text-xs text-slate-500 mr-auto self-center">
              Selected: <strong>{ctrl.chosenSerials.length}</strong> unit(s)
            </span>
            <Button variant="outline" onClick={() => ctrl.setSelectedProductForSerials(null)}>
              Cancel
            </Button>
            <Button onClick={ctrl.confirmSerialSelection}>Confirm Selection</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Non-Serialized Quantity Dialog */}
      <Dialog
        open={Boolean(ctrl.selectedProductForQty)}
        onOpenChange={(open) => !open && ctrl.setSelectedProductForQty(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add {ctrl.selectedProductForQty?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="text-xs text-slate-500">
              Current Stock:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {ctrl.selectedProductForQty?.stock ?? 0} {ctrl.selectedProductForQty?.unit}
              </strong>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Quantity</label>
                <Input
                  type="number"
                  min={1}
                  value={ctrl.qtyDialogCount}
                  onChange={(e) => ctrl.setQtyDialogCount(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Selling Price (₹)</label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={ctrl.qtyDialogPrice}
                  onChange={(e) => ctrl.setQtyDialogPrice(e.target.value)}
                />
              </div>
            </div>

            {ctrl.mode === 'create' && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border space-y-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Short on stock? Quick Add Quantity
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    placeholder="Qty to stock-in"
                    className="h-8 text-xs"
                    value={ctrl.quickAddQtyAmount}
                    onChange={(e) => ctrl.setQuickAddQtyAmount(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={ctrl.quickQtyLoading}
                    onClick={ctrl.handleQuickAddQtyInDialog}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Inward
                  </Button>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => ctrl.setSelectedProductForQty(null)}>
              Cancel
            </Button>
            <Button onClick={ctrl.confirmQtySelection}>Add to Bill</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Add Customer Modal */}
      <Dialog open={ctrl.isCustomerModalOpen} onOpenChange={ctrl.setIsCustomerModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Quick Add Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">Customer Name *</label>
              <Input
                placeholder="Full Name / Shop Name"
                value={ctrl.newCustName}
                onChange={(e) => ctrl.setNewCustName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Phone Number</label>
              <Input
                placeholder="10-digit mobile"
                value={ctrl.newCustPhone}
                onChange={(e) => ctrl.setNewCustPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Address</label>
              <Input
                placeholder="City / Village / Street"
                value={ctrl.newCustAddress}
                onChange={(e) => ctrl.setNewCustAddress(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">GSTIN (Optional)</label>
                <Input
                  placeholder="09XXXXX..."
                  value={ctrl.newCustGstin}
                  onChange={(e) => ctrl.setNewCustGstin(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">State Code</label>
                <Input
                  placeholder="09"
                  value={ctrl.newCustStateCode}
                  onChange={(e) => ctrl.setNewCustStateCode(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => ctrl.setIsCustomerModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={ctrl.handleQuickCreateCustomer} disabled={ctrl.creatingCustomer}>
              {ctrl.creatingCustomer ? 'Creating...' : 'Save & Select'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Inward Modal (F7) */}
      <Dialog open={ctrl.isQuickInwardOpen} onOpenChange={ctrl.setIsQuickInwardOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Quick Stock Inward (POS)</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">Product</label>
              <select
                className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                value={ctrl.quickInwardProductId}
                onChange={(e) => ctrl.setQuickInwardProductId(e.target.value)}
              >
                <option value="">Select Product...</option>
                {ctrl.products.map((p) => {
                  const pid = getEntityId(p);
                  return (
                    <option key={pid} value={pid}>
                      {p.name} ({p.sku})
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedQuickInwardProduct?.trackSerials ? (
              <div className="space-y-1">
                <label className="text-xs font-medium">Serial Numbers (one per line or comma separated)</label>
                <textarea
                  rows={4}
                  className="w-full rounded-md border bg-background p-2 text-xs font-mono"
                  placeholder="SN001&#10;SN002"
                  value={ctrl.quickInwardSerials}
                  onChange={(e) => ctrl.setQuickInwardSerials(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-medium">Quantity</label>
                <Input
                  type="number"
                  min={1}
                  value={ctrl.quickInwardQty}
                  onChange={(e) => ctrl.setQuickInwardQty(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium">Reference / Supplier Bill No</label>
              <Input
                placeholder="Optional"
                value={ctrl.quickInwardInvoice}
                onChange={(e) => ctrl.setQuickInwardInvoice(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => ctrl.setIsQuickInwardOpen(false)}>
              Cancel
            </Button>
            <Button onClick={ctrl.handleSubmitQuickInward} disabled={ctrl.submittingQuickInward}>
              {ctrl.submittingQuickInward ? 'Saving...' : 'Add Stock'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Combo Package Modal */}
      <Dialog open={ctrl.isComboModalOpen} onOpenChange={ctrl.setIsComboModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Bundle Items into Combo Package</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">Package Name</label>
              <Input
                placeholder="e.g. Solar Kit Combo"
                value={ctrl.comboName}
                onChange={(e) => ctrl.setComboName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Fixed Combo Total Price (₹)</label>
              <Input
                type="number"
                min={0}
                value={ctrl.comboTotalPrice}
                onChange={(e) => ctrl.setComboTotalPrice(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={ctrl.comboGstInclusive}
                onChange={(e) => ctrl.setComboGstInclusive(e.target.checked)}
              />
              Combo total price includes GST
            </label>
            <div className="space-y-1">
              <label className="text-xs font-medium">Select Cart Items to Bundle</label>
              <div className="max-h-40 overflow-y-auto border rounded-lg p-2 space-y-1.5">
                {ctrl.cartItems.map((item) => {
                  const checked = ctrl.comboSelectedLineIds.includes(item.lineId);
                  return (
                    <label key={item.lineId} className="flex items-center justify-between text-xs cursor-pointer">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            ctrl.setComboSelectedLineIds((prev) =>
                              prev.includes(item.lineId)
                                ? prev.filter((id) => id !== item.lineId)
                                : [...prev, item.lineId]
                            )
                          }
                        />
                        {item.product.name} (x{item.quantity})
                      </span>
                      <span className="text-slate-500">{formatCurrency(item.unitPrice)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => ctrl.setIsComboModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={ctrl.confirmCreateCombo}>Create Combo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
