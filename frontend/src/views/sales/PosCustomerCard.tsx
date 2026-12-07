import { CheckCircle2, FileText, MapPin, Plus, Search, User } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { formatCurrency, getEntityId } from '../../core/utils/formatters';
import type { Customer } from '../../models/types';

export interface PosCustomerCardProps {
  customerId: string;
  setCustomerId: (id: string) => void;
  selectedCustomer: Customer | null;
  customerSearch: string;
  setCustomerSearch: (q: string) => void;
  showCustomerDropdown: boolean;
  setShowCustomerDropdown: (open: boolean) => void;
  filteredCustomers: Customer[];
  invoiceType: 'GST' | 'NON_GST' | 'COMPOSITION';
  setInvoiceType: (type: 'GST' | 'NON_GST' | 'COMPOSITION') => void;
  placeOfSupply: string;
  setPlaceOfSupply: (val: string) => void;
  placeOfSupplyCode: string;
  setPlaceOfSupplyCode: (val: string) => void;
  eInvoiceAckNo: string;
  setEInvoiceAckNo: (val: string) => void;
  eWayBillNo: string;
  setEWayBillNo: (val: string) => void;
  onOpenNewCustomerModal: () => void;
}

export function PosCustomerCard({
  customerId,
  setCustomerId,
  selectedCustomer,
  customerSearch,
  setCustomerSearch,
  showCustomerDropdown,
  setShowCustomerDropdown,
  filteredCustomers,
  invoiceType,
  setInvoiceType,
  placeOfSupply,
  setPlaceOfSupply,
  placeOfSupplyCode,
  setPlaceOfSupplyCode,
  eInvoiceAckNo,
  setEInvoiceAckNo,
  eWayBillNo,
  setEWayBillNo,
  onOpenNewCustomerModal,
}: PosCustomerCardProps) {
  return (
    <Card className="border-slate-200/80 dark:border-slate-800 shadow-sm">
      <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <User className="h-4 w-4 text-indigo-600" />
          Customer & Invoice Mode
        </CardTitle>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={onOpenNewCustomerModal}>
          <Plus className="h-3.5 w-3.5" />
          Quick Add (F4)
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Customer Searchable Dropdown */}
          <div className="relative space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Select Customer (F2) *
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="pos-customer-search"
                placeholder="Search customer by name, phone or GSTIN..."
                className="pl-9"
                value={customerSearch}
                onFocus={() => setShowCustomerDropdown(true)}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setShowCustomerDropdown(true);
                  if (!e.target.value) setCustomerId('');
                }}
              />
            </div>

            {showCustomerDropdown && (
              <div className="absolute z-30 mt-1 w-full max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg">
                {filteredCustomers.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500 text-center">No matching customers</div>
                ) : (
                  filteredCustomers.map((cust) => {
                    const cid = getEntityId(cust);
                    const isSelected = cid === customerId;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => {
                          setCustomerId(cid);
                          setCustomerSearch(cust.name);
                          setShowCustomerDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                          isSelected ? 'bg-indigo-50/80 dark:bg-indigo-950/60 font-semibold' : ''
                        }`}
                      >
                        <div>
                          <div className="text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            {cust.name}
                            {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />}
                          </div>
                          <div className="text-xs text-slate-500">
                            {cust.phone || 'No phone'} {cust.gstNumber ? `• GST: ${cust.gstNumber}` : ''}
                          </div>
                        </div>
                        {Number(cust.outstandingBalance || 0) > 0 && (
                          <span className="text-xs font-medium text-amber-600">
                            Due: {formatCurrency(cust.outstandingBalance)}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Invoice Type Toggle */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              Invoice Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'COMPOSITION', label: 'Bill of Supply' },
                  { id: 'GST', label: 'Tax Invoice (GST)' },
                  { id: 'NON_GST', label: 'Estimate' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInvoiceType(opt.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all ${
                    invoiceType === opt.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Selected Customer Pill */}
        {selectedCustomer && (
          <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-50 dark:bg-slate-800/50 rounded-xl px-3 py-2 border border-slate-200/70 dark:border-slate-700/70">
            <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedCustomer.name}</span>
            {selectedCustomer.phone && <span className="text-slate-500">📞 {selectedCustomer.phone}</span>}
            {selectedCustomer.address && (
              <span className="text-slate-500 flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {selectedCustomer.address}
              </span>
            )}
            {selectedCustomer.gstNumber && (
              <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                GSTIN: {selectedCustomer.gstNumber}
              </span>
            )}
          </div>
        )}

        {/* GST Compliance / E-Way Details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Place of Supply</label>
            <Input
              placeholder={selectedCustomer?.state || 'State name'}
              value={placeOfSupply}
              onChange={(e) => setPlaceOfSupply(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">State Code</label>
            <Input
              placeholder={selectedCustomer?.stateCode || '09'}
              value={placeOfSupplyCode}
              onChange={(e) => setPlaceOfSupplyCode(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">E-Way Bill No</label>
            <Input
              placeholder="Optional"
              value={eWayBillNo}
              onChange={(e) => setEWayBillNo(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">E-Invoice Ack No</label>
            <Input
              placeholder="Optional"
              value={eInvoiceAckNo}
              onChange={(e) => setEInvoiceAckNo(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
