import { ChevronDown, Loader2, Plus, Receipt, Search, Trash2, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { QuotationFormController } from '../../controllers/useQuotationFormController';

export function QuotationFormView({ ctrl }: { ctrl: QuotationFormController }) {
  const filteredCustomers = ctrl.customers.filter((c) => {
    const q = ctrl.customerSearch.toLowerCase();
    return !q || c.name?.toLowerCase().includes(q) || c.phone?.includes(q);
  });

  const filteredProducts = ctrl.products.filter((p) => {
    const q = ctrl.productSearch.toLowerCase();
    return (
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.sku?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-3xl font-bold tracking-tight">
            {ctrl.mode === 'edit' ? 'Edit Quotation' : 'New Quotation'}
          </h2>
          <Button variant="outline" size="sm" onClick={ctrl.goBack}>
            Back
          </Button>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg border">
          <Button
            size="sm"
            variant={ctrl.invoiceType === 'GST' ? 'default' : 'ghost'}
            className={ctrl.invoiceType === 'GST' ? 'shadow-sm' : ''}
            onClick={() => ctrl.setInvoiceType('GST')}
          >
            GST Quotation
          </Button>
          <Button
            size="sm"
            variant={ctrl.invoiceType === 'NON_GST' ? 'default' : 'ghost'}
            className={ctrl.invoiceType === 'NON_GST' ? 'shadow-sm' : ''}
            onClick={() => ctrl.setInvoiceType('NON_GST')}
          >
            Non-GST Quotation
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Customer Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <div className="flex gap-2 relative">
                  <div className="relative flex items-center flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    <input
                      id="quot-customer-search"
                      type="text"
                      placeholder="Search customer by name or phone..."
                      className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-9 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
                      value={ctrl.customerSearch}
                      onChange={(e) => {
                        ctrl.setCustomerSearch(e.target.value);
                        ctrl.setSelectedCustomerId('');
                        ctrl.setShowCustomerDropdown(true);
                      }}
                      onFocus={() => ctrl.setShowCustomerDropdown(true)}
                      onBlur={() => setTimeout(() => ctrl.setShowCustomerDropdown(false), 150)}
                      autoComplete="off"
                    />
                    {ctrl.selectedCustomerId ? (
                      <button
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          ctrl.setCustomerSearch('');
                          ctrl.setSelectedCustomerId('');
                          ctrl.setShowCustomerDropdown(true);
                          document.getElementById('quot-customer-search')?.focus();
                        }}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : (
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    )}
                  </div>
                  <Button
                    onClick={() => ctrl.setIsAddCustomerModalOpen(true)}
                    className="h-10 px-3 whitespace-nowrap self-center"
                    variant="outline"
                    type="button"
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add New
                  </Button>
                </div>

                {ctrl.showCustomerDropdown && (
                  <div className="absolute z-50 mt-1 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                    {filteredCustomers.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-slate-400">No customers found</div>
                    ) : (
                      filteredCustomers.map((c) => {
                        const cid = getEntityId(c);
                        return (
                          <button
                            key={cid}
                            type="button"
                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between transition-colors ${
                              ctrl.selectedCustomerId === cid
                                ? 'bg-primary/5 text-primary font-semibold'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              ctrl.setSelectedCustomerId(cid);
                              ctrl.setCustomerSearch(`${c.name} (${c.phone || ''})`);
                              ctrl.setShowCustomerDropdown(false);
                            }}
                          >
                            <span>{c.name}</span>
                            <span className="text-xs text-slate-400">{c.phone}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add Items to Quote</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                  <input
                    id="quot-product-search"
                    type="text"
                    placeholder="Search product by name or SKU..."
                    className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm"
                    value={ctrl.productSearch}
                    onFocus={() => ctrl.setShowProductDropdown(true)}
                    onBlur={() => setTimeout(() => ctrl.setShowProductDropdown(false), 150)}
                    onChange={(e) => {
                      ctrl.setProductSearch(e.target.value);
                      ctrl.setShowProductDropdown(true);
                    }}
                  />
                  {ctrl.showProductDropdown && (
                    <div className="absolute z-40 mt-1 w-full bg-white dark:bg-slate-900 border rounded-lg shadow-lg max-h-56 overflow-y-auto">
                      {filteredProducts.map((p) => {
                        const pid = getEntityId(p);
                        return (
                          <button
                            key={pid}
                            type="button"
                            className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 flex justify-between"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              ctrl.setSelectedProductId(pid);
                              ctrl.setProductSearch(p.sku ? `${p.name} (${p.sku})` : p.name);
                              ctrl.setShowProductDropdown(false);
                            }}
                          >
                            <span>{p.name}</span>
                            <span className="text-xs text-slate-500">₹{p.sellingPrice}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <Input
                  type="number"
                  min={1}
                  placeholder="Qty"
                  className="w-24"
                  value={ctrl.quantityInput}
                  onChange={(e) => ctrl.setQuantityInput(e.target.value)}
                />
                <Button type="button" onClick={ctrl.addToCart}>
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>

              <div className="rounded-md border overflow-x-auto">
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
                        <TableCell colSpan={5} className="text-center py-6 text-slate-500">
                          No items added yet
                        </TableCell>
                      </TableRow>
                    ) : (
                      ctrl.cart.map((item) => (
                        <TableRow key={item.productId}>
                          <TableCell>
                            <div className="font-medium">{item.name}</div>
                            {item.wattage > 0 && (
                              <div className="text-xs text-slate-500">{item.wattage}W</div>
                            )}
                          </TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              className="w-24 h-8"
                              value={item.unitPrice || ''}
                              onChange={(e) =>
                                ctrl.updateItemPrice(
                                  item.productId,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                            />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            ₹{item.totalPrice.toFixed(2)}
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
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" /> Quote Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium">Valid Until</label>
                <Input
                  type="date"
                  value={ctrl.validUntil}
                  onChange={(e) => ctrl.setValidUntil(e.target.value)}
                />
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

              <div className="space-y-2 border-t pt-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Services / Charges
                </span>
                {ctrl.selectedServices.map((service, index) => (
                  <div key={index} className="p-2.5 rounded-lg border space-y-2 bg-slate-50 dark:bg-slate-900">
                    <Input
                      placeholder="Charge Name (e.g. Installation)"
                      value={service.name}
                      onChange={(e) => {
                        const next = [...ctrl.selectedServices];
                        next[index].name = e.target.value;
                        ctrl.setSelectedServices(next);
                      }}
                      className="text-xs h-8"
                    />
                    <div className="flex gap-2">
                      <select
                        className="w-1/2 rounded-lg border px-2 py-1 text-xs bg-background"
                        value={service.gstRate || '0'}
                        onChange={(e) => {
                          const next = [...ctrl.selectedServices];
                          next[index].gstRate = e.target.value;
                          ctrl.setSelectedServices(next);
                        }}
                      >
                        <option value="0">0% GST</option>
                        <option value="5">5% GST</option>
                        <option value="12">12% GST</option>
                        <option value="18">18% GST</option>
                        <option value="28">28% GST</option>
                      </select>
                      <select
                        className="w-1/2 rounded-lg border px-2 py-1 text-xs bg-background"
                        value={service.isGstInclusive ? 'true' : 'false'}
                        onChange={(e) => {
                          const next = [...ctrl.selectedServices];
                          next[index].isGstInclusive = e.target.value === 'true';
                          ctrl.setSelectedServices(next);
                        }}
                      >
                        <option value="true">Inclusive</option>
                        <option value="false">Exclusive</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        className="text-xs h-8"
                        value={service.amount}
                        onChange={(e) => {
                          const next = [...ctrl.selectedServices];
                          next[index].amount = e.target.value;
                          ctrl.setSelectedServices(next);
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 h-8 w-8"
                        onClick={() =>
                          ctrl.setSelectedServices(ctrl.selectedServices.filter((_, i) => i !== index))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-dashed text-xs"
                  onClick={() =>
                    ctrl.setSelectedServices([
                      ...ctrl.selectedServices,
                      { name: '', amount: '0', gstRate: '18', isGstInclusive: true },
                    ])
                  }
                >
                  + Add Service / Extra Charge
                </Button>
              </div>

              {ctrl.invoiceType === 'GST' && (
                <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl space-y-1.5 text-xs border">
                  <div className="flex justify-between">
                    <span>Taxable Value</span>
                    <span className="font-mono font-bold">₹{ctrl.totals.taxableAmount.toFixed(2)}</span>
                  </div>
                  {ctrl.totals.isInterState ? (
                    <div className="flex justify-between text-indigo-600 font-semibold font-mono">
                      <span>IGST</span>
                      <span>₹{ctrl.totals.taxAmount.toFixed(2)}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-indigo-600 font-semibold font-mono">
                        <span>CGST</span>
                        <span>₹{ctrl.totals.cgstAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-indigo-600 font-semibold font-mono">
                        <span>SGST</span>
                        <span>₹{ctrl.totals.sgstAmount.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>Grand Total</span>
                <span className="text-primary">₹{ctrl.totals.grandTotal.toFixed(2)}</span>
              </div>

              <Button
                className="w-full h-11"
                onClick={ctrl.handleSaveQuotation}
                disabled={ctrl.isSubmitting || ctrl.cart.length === 0 || !ctrl.selectedCustomerId}
              >
                {ctrl.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : ctrl.mode === 'edit' ? (
                  'Update Quotation'
                ) : (
                  'Generate Quotation'
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Customer Modal */}
      <Dialog open={ctrl.isAddCustomerModalOpen} onOpenChange={ctrl.setIsAddCustomerModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Customer</DialogTitle>
          </DialogHeader>
          <form onSubmit={ctrl.handleAddCustomerSubmit} className="space-y-3 py-2">
            <Input
              placeholder="Name *"
              required
              value={ctrl.newCustomerData.name}
              onChange={(e) => ctrl.setNewCustomerData({ ...ctrl.newCustomerData, name: e.target.value })}
            />
            <Input
              placeholder="Phone"
              value={ctrl.newCustomerData.phone}
              onChange={(e) => ctrl.setNewCustomerData({ ...ctrl.newCustomerData, phone: e.target.value })}
            />
            <Input
              placeholder="Email"
              value={ctrl.newCustomerData.email}
              onChange={(e) => ctrl.setNewCustomerData({ ...ctrl.newCustomerData, email: e.target.value })}
            />
            <Input
              placeholder="Address"
              value={ctrl.newCustomerData.address}
              onChange={(e) => ctrl.setNewCustomerData({ ...ctrl.newCustomerData, address: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="GST Number"
                value={ctrl.newCustomerData.gstNumber}
                onChange={(e) => ctrl.setNewCustomerData({ ...ctrl.newCustomerData, gstNumber: e.target.value })}
              />
              <Input
                placeholder="State Code (e.g. 09)"
                value={ctrl.newCustomerData.stateCode}
                onChange={(e) => ctrl.setNewCustomerData({ ...ctrl.newCustomerData, stateCode: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => ctrl.setIsAddCustomerModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={ctrl.isSubmittingCustomer}>
                {ctrl.isSubmittingCustomer ? 'Saving...' : 'Save Customer'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
