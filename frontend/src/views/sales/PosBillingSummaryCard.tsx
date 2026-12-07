import { CreditCard, Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { formatCurrency } from '../../core/utils/formatters';
import { PAYMENT_MODES, type SaleFormController } from '../../controllers/useSaleFormController';
import type { SalePayment } from '../../models/types';

export interface PosBillingSummaryCardProps {
  mode: 'create' | 'edit';
  submitting: boolean;
  discount: string;
  setDiscount: (val: string) => void;
  billingSummary: SaleFormController['billingSummary'];
  payments: SalePayment[];
  addPaymentSplit: () => void;
  updatePaymentSplit: (index: number, patch: Partial<SalePayment>) => void;
  removePaymentSplit: (index: number) => void;
  fillExactBalanceToFirstPayment: () => void;
  handleSubmit: () => void;
}

export function PosBillingSummaryCard({
  mode,
  submitting,
  discount,
  setDiscount,
  billingSummary,
  payments,
  addPaymentSplit,
  updatePaymentSplit,
  removePaymentSplit,
  fillExactBalanceToFirstPayment,
  handleSubmit,
}: PosBillingSummaryCardProps) {
  return (
    <Card className="border-slate-200/80 dark:border-slate-800 shadow-sm sticky top-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-emerald-600" />
          Summary & Payments
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Totals breakdown */}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Subtotal (Taxable)</span>
            <span className="tabular-nums">{formatCurrency(billingSummary.subtotal)}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">Discount (₹)</span>
            <Input
              type="number"
              min={0}
              className="w-28 h-8 text-right text-xs"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </div>

          {!billingSummary.isTaxExempt && (
            <>
              {billingSummary.isInterState ? (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>IGST</span>
                  <span className="tabular-nums">{formatCurrency(billingSummary.igstAmount)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>CGST</span>
                    <span className="tabular-nums">{formatCurrency(billingSummary.cgstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>SGST</span>
                    <span className="tabular-nums">{formatCurrency(billingSummary.sgstAmount)}</span>
                  </div>
                </>
              )}
            </>
          )}

          {billingSummary.roundOff !== 0 && (
            <div className="flex justify-between text-xs text-slate-500">
              <span>Round Off</span>
              <span className="tabular-nums">
                {billingSummary.roundOff > 0 ? `+${billingSummary.roundOff}` : billingSummary.roundOff}
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-lg font-bold text-slate-900 dark:text-slate-100">
            <span>Grand Total</span>
            <span className="tabular-nums text-indigo-600 dark:text-indigo-400">
              {formatCurrency(billingSummary.grandTotal)}
            </span>
          </div>
        </div>

        {/* Payments */}
        <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Payment Splits
            </span>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-[11px]"
                onClick={fillExactBalanceToFirstPayment}
              >
                Full Paid
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-7 text-[11px]" onClick={addPaymentSplit}>
                <Plus className="h-3 w-3 mr-1" />
                Split
              </Button>
            </div>
          </div>

          {payments.map((payment, index) => (
            <div
              key={index}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
            >
              <div className="flex items-center gap-2">
                <select
                  className="h-8 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-medium"
                  value={payment.paymentMode}
                  onChange={(e) => updatePaymentSplit(index, { paymentMode: e.target.value })}
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m.replace('_', ' ')}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={0}
                  className="w-28 h-8 text-right text-xs font-semibold"
                  value={payment.amount}
                  onChange={(e) => updatePaymentSplit(index, { amount: e.target.value })}
                />
                {payments.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-500"
                    onClick={() => removePaymentSplit(index)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              {(payment.paymentMode === 'UPI' ||
                payment.paymentMode === 'BANK' ||
                payment.paymentMode === 'CHEQUE' ||
                payment.paymentMode === 'CREDIT_CARD') && (
                <Input
                  placeholder="Txn / UTR / Cheque Ref No"
                  className="h-7 text-xs"
                  value={payment.referenceNumber || ''}
                  onChange={(e) => updatePaymentSplit(index, { referenceNumber: e.target.value })}
                />
              )}

              {payment.paymentMode === 'BAJAJ_FINANCE' && (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="EMI Provider"
                    className="h-7 text-xs"
                    value={payment.emiProvider || ''}
                    onChange={(e) => updatePaymentSplit(index, { emiProvider: e.target.value })}
                  />
                  <Input
                    placeholder="DO / Loan Ref No"
                    className="h-7 text-xs"
                    value={payment.emiReferenceNumber || ''}
                    onChange={(e) => updatePaymentSplit(index, { emiReferenceNumber: e.target.value })}
                  />
                </div>
              )}
            </div>
          ))}

          <div className="flex justify-between text-xs pt-1">
            <span className="text-slate-500">Total Paid: {formatCurrency(billingSummary.totalPaid)}</span>
            <span
              className={`font-bold ${
                billingSummary.balanceDue > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            >
              {billingSummary.balanceDue > 0
                ? `Balance Due: ${formatCurrency(billingSummary.balanceDue)}`
                : 'Fully Paid'}
            </span>
          </div>
        </div>

        <Button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm gap-2"
        >
          <Save className="h-4 w-4" />
          {submitting
            ? 'Saving Invoice...'
            : mode === 'edit'
            ? 'Update & Print Invoice (F9)'
            : 'Save & Generate Bill (F9)'}
        </Button>
      </CardContent>
    </Card>
  );
}
