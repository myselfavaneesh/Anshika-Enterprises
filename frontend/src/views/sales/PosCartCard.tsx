import type { KeyboardEvent } from 'react';
import { Layers, Package, PackagePlus, Plus, Search, Trash2, Wrench } from 'lucide-react';
import { BarcodeScanner } from '../../components/BarcodeScanner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { formatCurrency, getEntityId } from '../../core/utils/formatters';
import type { ComboGroup, Product, SaleServiceLine } from '../../models/types';
import type { PosCartItem, SaleFormController } from '../../controllers/useSaleFormController';

export interface PosCartCardProps {
  mode: 'create' | 'edit';
  productSearch: string;
  setProductSearch: (q: string) => void;
  showProductDropdown: boolean;
  setShowProductDropdown: (open: boolean) => void;
  filteredProducts: Product[];
  handleProductSelect: (product: Product) => void;
  handleBarcodeOrSerialScan: (code: string) => void;
  handleProductSearchKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  onOpenQuickInward: () => void;
  onOpenComboDialog: () => void;
  comboGroups: ComboGroup[];
  removeComboGroup: (groupId: string) => void;
  computedItems: SaleFormController['billingSummary']['computedItems'];
  updateCartItemField: (
    lineId: string,
    patch: Partial<Pick<PosCartItem, 'quantity' | 'unitPrice' | 'wattage' | 'isGstInclusive'>>
  ) => void;
  removeCartItem: (lineId: string) => void;
  services: SaleServiceLine[];
  addServiceLine: () => void;
  updateServiceLine: (index: number, patch: Partial<SaleServiceLine>) => void;
  removeServiceLine: (index: number) => void;
}

export function PosCartCard({
  mode,
  productSearch,
  setProductSearch,
  showProductDropdown,
  setShowProductDropdown,
  filteredProducts,
  handleProductSelect,
  handleBarcodeOrSerialScan,
  handleProductSearchKeyDown,
  onOpenQuickInward,
  onOpenComboDialog,
  comboGroups,
  removeComboGroup,
  computedItems,
  updateCartItemField,
  removeCartItem,
  services,
  addServiceLine,
  updateServiceLine,
  removeServiceLine,
}: PosCartCardProps) {
  return (
    <Card className="border-slate-200/80 dark:border-slate-800 shadow-sm">
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Package className="h-4 w-4 text-indigo-600" />
          Products & Services Cart
        </CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <BarcodeScanner onScan={handleBarcodeOrSerialScan} buttonText="Scan" />
          {mode === 'create' && (
            <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={onOpenQuickInward}>
              <PackagePlus className="h-3.5 w-3.5" />
              Quick Inward (F7)
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={onOpenComboDialog}>
            <Layers className="h-3.5 w-3.5" />
            Combo Package
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={addServiceLine}>
            <Wrench className="h-3.5 w-3.5" />
            Add Service
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Product Search / Scan Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            id="pos-product-search"
            placeholder="Search product, SKU, HSN or scan Barcode / Serial + Enter (F1)..."
            className="pl-9"
            value={productSearch}
            onFocus={() => setShowProductDropdown(true)}
            onKeyDown={handleProductSearchKeyDown}
            onChange={(e) => {
              setProductSearch(e.target.value);
              setShowProductDropdown(true);
            }}
          />

          {showProductDropdown && (
            <div className="absolute z-30 mt-1 w-full max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl">
              {filteredProducts.length === 0 ? (
                <div className="p-4 text-xs text-center text-slate-500">
                  No matching products. Press Enter to lookup exact serial number.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const pid = getEntityId(product);
                  const stockCount = Number(product.stock ?? 0);
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => handleProductSelect(product)}
                      className="w-full text-left px-3 py-2.5 text-sm flex items-center justify-between hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">{product.name}</div>
                        <div className="text-xs text-slate-500">
                          SKU: {product.sku} • GST {product.gstRate}%{' '}
                          {product.trackSerials ? '• Serialized' : ''}
                          {Number(product.wattage || 0) > 0 ? ` • ${product.wattage}W` : ''}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {formatCurrency(product.sellingPrice)}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            stockCount <= 0 ? 'text-rose-500' : 'text-emerald-600'
                          }`}
                        >
                          Stock: {stockCount} {product.unit}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Active Combo Packages Banner */}
        {comboGroups.length > 0 && (
          <div className="space-y-2">
            {comboGroups.map((group) => (
              <div
                key={group.internalId}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-600" />
                  <span className="font-semibold text-indigo-900 dark:text-indigo-200">{group.name}</span>
                  <Badge variant="outline">Package: {formatCurrency(group.totalPrice)}</Badge>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-rose-600 hover:text-rose-700"
                  onClick={() => removeComboGroup(group.internalId)}
                >
                  Unbundle
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Cart Items List */}
        {computedItems.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500">
            Search or scan a product above to start building the bill.
          </div>
        ) : (
          <div className="space-y-3">
            {computedItems.map((item) => {
              const combo = comboGroups.find((g) => g.internalId === item.comboGroupId);
              return (
                <div
                  key={item.lineId}
                  className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        {item.product.name}
                        {combo && (
                          <Badge variant="secondary" className="text-[10px]">
                            {combo.name}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        SKU: {item.product.sku} • GST: {item.product.gstRate}%
                        {item.wattage > 0 ? ` • ${item.wattage}W (${item.calc.effectiveQty}W total)` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(item.calc.totalPrice)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-rose-500 hover:text-rose-700"
                        onClick={() => removeCartItem(item.lineId)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Line controls */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-slate-500">Qty</label>
                      {item.product.trackSerials ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full h-8 text-xs justify-between"
                          onClick={() => handleProductSelect(item.product)}
                        >
                          <span>{item.quantity} Serial(s)</span>
                          <Plus className="h-3 w-3" />
                        </Button>
                      ) : (
                        <Input
                          type="number"
                          min={1}
                          className="h-8 text-xs"
                          value={item.quantity}
                          onChange={(e) =>
                            updateCartItemField(item.lineId, {
                              quantity: Math.max(1, Math.floor(Number(e.target.value || 1))),
                            })
                          }
                        />
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-slate-500">
                        {combo ? 'Allocated Rate' : 'Unit Price (₹)'}
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        disabled={Boolean(combo)}
                        className="h-8 text-xs"
                        value={combo ? item.effectiveUnitPrice : item.unitPrice}
                        onChange={(e) =>
                          updateCartItemField(item.lineId, { unitPrice: Math.max(0, Number(e.target.value || 0)) })
                        }
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-slate-500">Wattage / Factor</label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 text-xs"
                        value={item.wattage}
                        onChange={(e) =>
                          updateCartItemField(item.lineId, { wattage: Math.max(0, Number(e.target.value || 0)) })
                        }
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 h-8 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.isGstInclusive}
                        disabled={Boolean(combo)}
                        onChange={(e) => updateCartItemField(item.lineId, { isGstInclusive: e.target.checked })}
                      />
                      GST Inclusive
                    </label>
                  </div>

                  {/* Assigned Serials Badges */}
                  {item.serialNumbers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.serialNumbers.map((sn) => (
                        <Badge key={sn} variant="outline" className="text-[10px] font-mono">
                          {sn}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Services Section */}
        {services.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Additional Services / Installation
            </h4>
            {services.map((svc, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-center">
                <Input
                  placeholder="Service description"
                  className="col-span-5 h-8 text-xs"
                  value={svc.name}
                  onChange={(e) => updateServiceLine(index, { name: e.target.value })}
                />
                <Input
                  type="number"
                  min={0}
                  placeholder="Amount"
                  className="col-span-3 h-8 text-xs"
                  value={svc.amount}
                  onChange={(e) => updateServiceLine(index, { amount: Number(e.target.value || 0) })}
                />
                <Input
                  type="number"
                  min={0}
                  placeholder="GST%"
                  className="col-span-2 h-8 text-xs"
                  value={svc.gstRate}
                  onChange={(e) => updateServiceLine(index, { gstRate: Number(e.target.value || 0) })}
                />
                <div className="col-span-2 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-500"
                    onClick={() => removeServiceLine(index)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
