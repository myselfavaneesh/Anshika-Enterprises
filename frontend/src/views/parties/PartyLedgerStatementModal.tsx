import { createPortal } from 'react-dom';
import { format } from 'date-fns';
import { Download, Loader2, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog';
import { formatCurrency, getEntityId } from '../../core/utils/formatters';
import {
  getLedgerEntryAmounts,
  type PartyLedgerController,
} from '../../controllers/usePartyLedgerController';

export function PartyLedgerStatementModal({ ctrl }: { ctrl: PartyLedgerController }) {
  const { businessProfile, party, openingBalance, totalDebit, totalCredit, closingBalance } = ctrl;

  const compName = businessProfile?.businessName || 'ANSHIKA ENTERPRISES';
  const compAddress = businessProfile?.addressLine1
    ? `${businessProfile.addressLine1}${
        businessProfile.addressLine2 ? `, ${businessProfile.addressLine2}` : ''
      }, ${businessProfile.city || ''}, ${businessProfile.state || 'Uttar Pradesh'}${
        businessProfile.pincode ? ` - ${businessProfile.pincode}` : ''
      }`
    : 'Phoolpur, Azamgarh, Uttar Pradesh - 276304';
  const compPhone = businessProfile?.phone || '8840527476';
  const compEmail = businessProfile?.email || 'anshikaenterprises@gmail.com';
  const compGstin = businessProfile?.gstin || '09BZOPK7723E1Z1';
  const compBankName = businessProfile?.bankName || 'Union Bank of India';
  const compAccountNo = businessProfile?.accountNumber || '359701010036291';
  const compIfsc = businessProfile?.ifscCode || 'UBIN0535974';
  const compUpi = businessProfile?.upiId || '';

  const statementContent = (
    <div className="p-8 print:p-0 bg-white text-slate-900 font-sans" id="printable-account-statement">
      <div className="flex justify-between items-start pb-4 border-b-2 border-slate-900">
        <div className="space-y-1 max-w-md">
          <h1 className="text-2xl font-black tracking-tight text-slate-950 uppercase">{compName}</h1>
          <p className="text-xs text-slate-600 leading-relaxed">{compAddress}</p>
          <p className="text-xs text-slate-700 font-medium">
            Phone: <span className="font-bold">{compPhone}</span> | Email: {compEmail}
          </p>
          <p className="text-xs font-bold text-slate-900">GSTIN: {compGstin}</p>
        </div>

        <div className="text-right space-y-1">
          <div className="inline-block bg-slate-900 text-white px-3 py-1 rounded text-sm font-black tracking-wider uppercase">
            STATEMENT OF ACCOUNT
          </div>
          <p className="text-xs text-slate-500 pt-1">
            Statement Date:{' '}
            <span className="font-semibold text-slate-800">{format(new Date(), 'dd/MM/yyyy')}</span>
          </p>
          <p className="text-xs text-slate-500">
            Period: <span className="font-semibold text-slate-800">{ctrl.periodLabel}</span>
          </p>
        </div>
      </div>

      <div className="my-5 p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row print:flex-row justify-between items-start gap-4 text-xs">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Statement For (Party):
          </p>
          <p className="text-base font-bold text-slate-950 mt-0.5">{party?.name}</p>
          {party?.phone && (
            <p className="text-slate-600 mt-0.5">
              Phone: <strong>{party.phone}</strong>
            </p>
          )}
          {party?.address && <p className="text-slate-600 mt-0.5 max-w-sm">{party.address}</p>}
          <p className="text-slate-600 mt-0.5">
            GSTIN: <strong>{party?.gstNumber || 'Unregistered / NA'}</strong>
          </p>
        </div>

        <div className="bg-white p-3 rounded border border-slate-200 min-w-[220px] text-right space-y-1">
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Opening Balance:</span>
            <span className="font-mono font-bold text-slate-900">{formatCurrency(openingBalance)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Total Billed (Dr):</span>
            <span className="font-mono font-bold text-red-600">{formatCurrency(totalDebit)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Total Paid (Cr):</span>
            <span className="font-mono font-bold text-emerald-600">{formatCurrency(totalCredit)}</span>
          </div>
          <div className="flex justify-between gap-4 pt-1 border-t border-slate-200 text-sm">
            <span className="font-bold text-slate-900">Net Due Balance:</span>
            <span className="font-mono font-black text-slate-950">
              {formatCurrency(Math.abs(closingBalance))}
            </span>
          </div>
          <p className="text-[10px] font-semibold text-amber-700">
            {closingBalance === 0
              ? '(Settled / चुकता)'
              : ctrl.isCustomer
              ? closingBalance > 0
                ? '(You Get / लेना है)'
                : '(Advance Credit / एडवांस जमा)'
              : closingBalance > 0
              ? '(You Give / देना है)'
              : '(Advance Paid / एडवांस दिया)'}
          </p>
        </div>
      </div>

      <div className="border border-slate-300 rounded overflow-hidden print:overflow-visible mb-6 text-xs">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
              <th className="py-2 px-2 text-left w-10">#</th>
              <th className="py-2 px-2 text-left w-24">Date</th>
              <th className="py-2 px-2 text-left w-24">Voucher #</th>
              <th className="py-2 px-3 text-left">Particulars</th>
              <th className="py-2 px-2 text-right w-24">Debit (₹)</th>
              <th className="py-2 px-2 text-right w-24">Credit (₹)</th>
              <th className="py-2 px-3 text-right w-28">Balance (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-normal">
            {(openingBalance !== 0 || ctrl.startDate) && (
              <tr className="bg-slate-50/70 font-medium">
                <td className="py-2 px-2 text-slate-400">1</td>
                <td className="py-2 px-2 font-mono text-slate-600">
                  {ctrl.startDate ? format(new Date(ctrl.startDate), 'dd/MM/yyyy') : 'Prior'}
                </td>
                <td className="py-2 px-2 font-mono text-slate-500">OP-BAL</td>
                <td className="py-2 px-3 font-semibold text-slate-700">
                  Opening Balance b/f (पिछला बकाया)
                </td>
                <td className="py-2 px-2 text-right font-mono text-red-600 font-semibold">
                  {openingBalance > 0 ? openingBalance.toFixed(2) : '-'}
                </td>
                <td className="py-2 px-2 text-right font-mono text-emerald-600 font-semibold">
                  {openingBalance < 0 ? Math.abs(openingBalance).toFixed(2) : '-'}
                </td>
                <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                  {openingBalance.toFixed(2)}
                </td>
              </tr>
            )}

            {ctrl.filteredLedger.map((entry: any, idx: number) => {
              const isPayment = entry.type === 'PAYMENT';
              const { dr, cr } = getLedgerEntryAmounts(entry, ctrl.isCustomer);
              const rowNumber = openingBalance !== 0 || ctrl.startDate ? idx + 2 : idx + 1;

              const description = isPayment
                ? `Payment via ${
                    entry.paymentMode === 'SCRAP'
                      ? 'Battery Scrap (कबाड़)'
                      : entry.paymentMode || 'Cash'
                  }${entry.notes ? ` • ${entry.notes}` : ''}`
                : entry.items
                    ?.map((it: any) => `${it.productId?.name || 'Product'} (x${it.quantity || 1})`)
                    .join(', ') || (ctrl.isCustomer ? 'Sales Invoice' : 'Purchase Bill');

              return (
                <tr key={getEntityId(entry)} className="hover:bg-slate-50/50">
                  <td className="py-2 px-2 text-slate-400">{rowNumber}</td>
                  <td className="py-2 px-2 font-mono text-slate-700">
                    {format(new Date(entry.date), 'dd/MM/yyyy')}
                  </td>
                  <td className="py-2 px-2 font-mono font-medium text-slate-800">
                    {entry.invoiceNumber || entry.referenceId || '-'}
                  </td>
                  <td className="py-2 px-3 text-slate-700 leading-tight">
                    <span className="font-semibold block">
                      {isPayment
                        ? entry.paymentType === 'MONEY_IN'
                          ? 'Payment In'
                          : 'Payment Out'
                        : ctrl.isCustomer
                        ? 'Sales Invoice'
                        : 'Purchase Bill'}
                    </span>
                    <span className="text-[11px] text-slate-500">{description}</span>
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-red-600 font-medium">
                    {dr > 0 ? dr.toFixed(2) : '-'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-emerald-600 font-medium">
                    {cr > 0 ? cr.toFixed(2) : '-'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                    {Number(entry.runningBalance ?? 0).toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-900">
              <td colSpan={4} className="py-2.5 px-3 uppercase text-right">
                Statement Period Totals:
              </td>
              <td className="py-2.5 px-2 text-right font-mono text-red-600 font-bold">
                ₹{totalDebit.toFixed(2)}
              </td>
              <td className="py-2.5 px-2 text-right font-mono text-emerald-600 font-bold">
                ₹{totalCredit.toFixed(2)}
              </td>
              <td className="py-2.5 px-3 text-right font-mono font-black text-slate-950 text-sm">
                ₹{closingBalance.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="statement-footer grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-xs">
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
          <p className="font-bold text-slate-900 uppercase text-[10px] tracking-wider">
            Payment / Bank Transfer Info:
          </p>
          <p className="text-slate-700">
            Bank: <strong className="text-slate-900">{compBankName}</strong>
          </p>
          <p className="text-slate-700">
            A/C No: <strong className="text-slate-900 font-mono">{compAccountNo}</strong>
          </p>
          <p className="text-slate-700">
            IFSC Code: <strong className="text-slate-900 font-mono">{compIfsc}</strong>
          </p>
          {compUpi && (
            <p className="text-slate-700">
              UPI ID: <strong className="text-blue-700 font-mono">{compUpi}</strong>
            </p>
          )}
          <p className="text-[10px] text-slate-500 pt-1">
            *Please mention voucher/invoice number in your payment remarks.
          </p>
        </div>

        <div className="flex flex-col justify-between items-end text-right">
          <div>
            <p className="font-bold text-slate-900 text-xs">For {compName.toUpperCase()}</p>
          </div>
          <div className="pt-12">
            <div className="w-48 border-t border-slate-400 text-center">
              <p className="text-[11px] font-semibold text-slate-700 mt-1">Authorized Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {ctrl.isStatementModalOpen && (
        <style>{`
          @media print {
            @page { size: A4 portrait; margin: 10mm; }
            html, body {
              background: #ffffff !important;
              margin: 0 !important;
              padding: 0 !important;
              height: auto !important;
              min-height: 0 !important;
              overflow: visible !important;
            }
            body > *:not(.statement-print-root) {
              display: none !important;
            }
            .statement-print-root {
              display: block !important;
              position: static !important;
              width: 100% !important;
              background: #ffffff !important;
              color: #0f172a !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .statement-print-root table {
              width: 100%;
              border-collapse: collapse;
              page-break-inside: auto;
            }
            .statement-print-root thead { display: table-header-group; }
            .statement-print-root tfoot { display: table-row-group; }
            .statement-print-root tr { break-inside: avoid; page-break-inside: avoid; }
            .statement-print-root .statement-footer { break-inside: avoid; page-break-inside: avoid; }
          }
        `}</style>
      )}
      {ctrl.isStatementModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(<div className="statement-print-root hidden print:block">{statementContent}</div>, document.body)}
      <Dialog open={ctrl.isStatementModalOpen} onOpenChange={ctrl.setIsStatementModalOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[92vh] overflow-y-auto p-0 border border-slate-200 dark:border-slate-800">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900 sticky top-0 z-10">
            <div>
              <DialogTitle className="text-lg font-bold">Account Statement Preview</DialogTitle>
              <p className="text-xs text-slate-500">
                Official statement with business header, party details, and bank info
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={ctrl.handlePrintStatement} className="font-semibold text-xs">
                <Printer className="w-3.5 h-3.5 mr-1.5" /> Print Statement
              </Button>
              <Button
                size="sm"
                onClick={ctrl.handleDownloadPDF}
                disabled={ctrl.isDownloadingPdf}
                className="font-semibold text-xs"
              >
                {ctrl.isDownloadingPdf ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Generating...
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 mr-1.5" /> Download PDF
                  </>
                )}
              </Button>
            </div>
          </div>

          {statementContent}
        </DialogContent>
      </Dialog>
    </>
  );
}
