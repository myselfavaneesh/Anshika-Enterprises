import { format } from 'date-fns';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Loader2,
  MessageCircle,
  Pencil,
  Phone,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { formatCurrency, getEntityId } from '../../core/utils/formatters';
import type {
  LedgerFilterType,
  LedgerPresetType,
  PartyLedgerController,
} from '../../controllers/usePartyLedgerController';
import { PartyLedgerPaymentDialogs } from './PartyLedgerPaymentDialogs';
import { PartyLedgerStatementModal } from './PartyLedgerStatementModal';

export function PartyLedgerView({ ctrl }: { ctrl: PartyLedgerController }) {
  if (ctrl.isLoading || !ctrl.party) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm font-medium">Loading ledger statement &amp; running balance...</p>
      </div>
    );
  }

  const { party, openingBalance, closingBalance, totalDebit, totalCredit, isCustomer } = ctrl;

  const PRESETS: Array<{ id: LedgerPresetType; label: string }> = [
    { id: 'ALL', label: 'All Time' },
    { id: 'TODAY', label: 'Today' },
    { id: 'THIS_MONTH', label: 'This Month' },
    { id: 'LAST_MONTH', label: 'Last Month' },
    { id: 'FY', label: 'Financial Year' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-account-statement, #printable-account-statement * { visibility: visible; }
          #printable-account-statement {
            position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 20px;
            background: white !important; color: black !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={ctrl.goBackToParties} className="h-9 w-9">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {party.name}
              </h2>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider ${
                  isCustomer
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                    : 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                }`}
              >
                {isCustomer ? 'Customer Ledger' : 'Supplier Ledger'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
              {party.phone && <span>Phone: {party.phone}</span>}
              {party.gstNumber && <span>• GSTIN: {party.gstNumber}</span>}
              <span>• Period: {ctrl.periodLabel}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {party.phone && (
            <Button
              variant="outline"
              size="sm"
              onClick={ctrl.handleCall}
              className="text-blue-600 border-blue-200 hover:bg-blue-50"
            >
              <Phone className="w-3.5 h-3.5 mr-1.5" /> Call
            </Button>
          )}
          {party.phone && (
            <Button
              variant="outline"
              size="sm"
              onClick={ctrl.handleSendWhatsAppStatement}
              className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
            >
              <MessageCircle className="w-3.5 h-3.5 mr-1.5 text-emerald-600" /> WhatsApp Statement
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={ctrl.handleExportCSV}>
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-green-600" /> Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => ctrl.setIsStatementModalOpen(true)}>
            <Printer className="w-3.5 h-3.5 mr-1.5" /> Statement (PDF/Print)
          </Button>
          <Button
            size="sm"
            onClick={() => ctrl.setIsPaymentModalOpen(true)}
            className="bg-primary text-primary-foreground font-semibold"
          >
            <IndianRupee className="w-3.5 h-3.5 mr-1.5" /> Record Payment
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Opening Balance b/f</span>
            <RotateCcw className="w-3.5 h-3.5 opacity-60" />
          </div>
          <p className="text-xl font-bold font-mono tracking-tight mt-2">
            {formatCurrency(Math.abs(openingBalance))}
          </p>
          <div className="mt-2 text-[11px] font-medium">
            {openingBalance === 0 ? (
              <span className="text-slate-400 font-mono">Nil / Zero Balance</span>
            ) : openingBalance > 0 ? (
              <span className="text-amber-600">
                {isCustomer ? 'Previous Due (लेना बाकी)' : 'Previous Due (देना बाकी)'}
              </span>
            ) : (
              <span className="text-purple-600">
                {isCustomer ? 'Advance from Customer' : 'Advance to Supplier'}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{isCustomer ? 'Total Sales Billed' : 'Total Purchases Billed'}</span>
            <FileText className="w-3.5 h-3.5 opacity-60 text-blue-500" />
          </div>
          <p className="text-xl font-bold font-mono tracking-tight text-red-600 mt-2">
            {formatCurrency(totalDebit)}
          </p>
          <div className="mt-2 text-[11px] text-slate-500">Period Debit (Dr) Total</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{isCustomer ? 'Total Received (Cr)' : 'Total Disbursed (Cr)'}</span>
            <IndianRupee className="w-3.5 h-3.5 opacity-60 text-emerald-500" />
          </div>
          <p className="text-xl font-bold font-mono tracking-tight text-emerald-600 mt-2">
            {formatCurrency(totalCredit)}
          </p>
          <div className="mt-2 text-[11px] text-slate-500">Period Credit (Cr) Total</div>
        </div>

        <div
          className={`p-4 rounded-xl border shadow-xs ${
            closingBalance === 0
              ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
              : isCustomer
              ? closingBalance > 0
                ? 'border-amber-200 bg-amber-50/50 dark:bg-amber-950/20'
                : 'border-purple-200 bg-purple-50/50 dark:bg-purple-950/20'
              : closingBalance > 0
              ? 'border-red-200 bg-red-50/50 dark:bg-red-950/20'
              : 'border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20'
          }`}
        >
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 text-xs font-medium">
            <span>Closing Net Balance</span>
            {closingBalance === 0 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            )}
          </div>
          <p className="text-xl font-bold font-mono tracking-tight mt-2">
            {formatCurrency(Math.abs(closingBalance))}
          </p>
          <div className="mt-2 text-[11px] font-semibold">
            {closingBalance === 0 ? (
              <span className="text-emerald-600">All Settled (हिसाब चुकता)</span>
            ) : isCustomer ? (
              closingBalance > 0 ? (
                <span className="text-amber-700 font-bold">You Get (लेना बाकी है)</span>
              ) : (
                <span className="text-purple-700 font-bold">Advance Credit (एडवांस जमा)</span>
              )
            ) : closingBalance > 0 ? (
              <span className="text-red-700 font-bold">You Give (देना बाकी है)</span>
            ) : (
              <span className="text-emerald-700 font-bold">Advance Paid (एडवांस दिया)</span>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Period:
            </span>
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                variant={ctrl.activePreset === p.id ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs px-2.5"
                onClick={() => ctrl.handleSelectPreset(p.id)}
              >
                {p.label}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">From:</span>
            <Input
              type="date"
              value={ctrl.startDate}
              onChange={(e) => {
                ctrl.setStartDate(e.target.value);
                ctrl.setActivePreset('CUSTOM');
              }}
              className="h-7 text-xs w-36 px-2 py-0"
            />
            <span className="text-slate-500">To:</span>
            <Input
              type="date"
              value={ctrl.endDate}
              onChange={(e) => {
                ctrl.setEndDate(e.target.value);
                ctrl.setActivePreset('CUSTOM');
              }}
              className="h-7 text-xs w-36 px-2 py-0"
            />
            {(ctrl.startDate || ctrl.endDate) && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => ctrl.handleSelectPreset('ALL')}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 flex-1 max-w-sm">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <Input
                type="text"
                placeholder="Search invoice #, scrap, notes, product..."
                value={ctrl.searchQuery}
                onChange={(e) => ctrl.setSearchQuery(e.target.value)}
                className="h-8 text-xs pl-8 pr-3 w-full"
              />
            </div>
            {ctrl.searchQuery && (
              <Button variant="ghost" size="sm" className="h-8 text-xs px-2" onClick={() => ctrl.setSearchQuery('')}>
                Reset
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Filter By:</span>
            <Select
              value={ctrl.typeFilter}
              onValueChange={(val: LedgerFilterType) => ctrl.setTypeFilter(val)}
            >
              <SelectTrigger className="h-8 text-xs w-36">
                <SelectValue placeholder="All Entries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Transactions</SelectItem>
                <SelectItem value="INVOICE">{isCustomer ? 'Invoices Only' : 'Purchase Bills'}</SelectItem>
                <SelectItem value="PAYMENT">Payments Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Account Ledger Entries ({ctrl.filteredLedger.length})
          </h3>
          <div className="text-xs font-mono text-slate-500">
            Statement Period: <span className="font-semibold">{ctrl.periodLabel}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[760px]">
            <TableHeader className="bg-slate-50/80 dark:bg-slate-900/80">
              <TableRow>
                <TableHead className="w-36 text-[11px] font-bold uppercase">Date &amp; Time</TableHead>
                <TableHead className="text-[11px] font-bold uppercase">Particulars</TableHead>
                <TableHead className="w-32 text-[11px] font-bold uppercase">Voucher / Ref</TableHead>
                <TableHead className="w-32 text-right text-[11px] font-bold uppercase text-red-600">
                  Debit (Dr)
                </TableHead>
                <TableHead className="w-32 text-right text-[11px] font-bold uppercase text-emerald-600">
                  Credit (Cr)
                </TableHead>
                <TableHead className="w-36 text-right text-[11px] font-bold uppercase">Net Balance</TableHead>
                <TableHead className="w-20 text-center text-[11px] font-bold uppercase">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(openingBalance !== 0 || ctrl.startDate) && (
                <TableRow className="bg-slate-50/70 dark:bg-slate-900/50 border-b border-dashed font-medium">
                  <TableCell className="text-xs text-slate-500 font-mono">
                    {ctrl.startDate ? format(new Date(ctrl.startDate), 'dd MMM yyyy') : 'Prior'}
                  </TableCell>
                  <TableCell className="text-xs font-semibold">
                    Opening Balance b/f (पिछला बकाया)
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-slate-500">OP-BAL</TableCell>
                  <TableCell className="text-right font-mono text-xs text-red-600">
                    {openingBalance > 0 ? formatCurrency(openingBalance) : '-'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-emerald-600">
                    {openingBalance < 0 ? formatCurrency(Math.abs(openingBalance)) : '-'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold">
                    {formatCurrency(openingBalance)}
                  </TableCell>
                  <TableCell className="text-center text-slate-400 text-xs">-</TableCell>
                </TableRow>
              )}

              {ctrl.filteredLedger.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-slate-400 text-xs">
                    <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No transactions recorded for this selected period and filter.
                  </TableCell>
                </TableRow>
              ) : (
                ctrl.filteredLedger.map((entry: any) => {
                  const eid = getEntityId(entry);
                  const isPayment = entry.type === 'PAYMENT';
                  const billAmount = !isPayment ? Number(entry.grandTotal || 0) : 0;
                  const paidAmount = isPayment ? Number(entry.amount || 0) : 0;

                  const description = isPayment
                    ? `Payment ${entry.paymentType === 'MONEY_IN' ? 'Received' : 'Disbursed'} via ${
                        entry.paymentMode === 'SCRAP'
                          ? 'Battery Scrap (कबाड़)'
                          : entry.paymentMode || 'Cash'
                      }${entry.notes ? ` • ${entry.notes}` : ''}`
                    : entry.items
                        ?.map((item: any) => {
                          const sn = item.serialNumbers?.length
                            ? ` [SN: ${item.serialNumbers.join(', ')}]`
                            : '';
                          return `${item.productId?.name || 'Product'}${sn}`;
                        })
                        .join(', ') || 'Tax Invoice';

                  return (
                    <TableRow key={eid} className="group hover:bg-slate-50/90 dark:hover:bg-slate-900/60">
                      <TableCell className="whitespace-nowrap">
                        <span className="font-medium text-xs block">
                          {format(new Date(entry.date), 'dd MMM yyyy')}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 block">
                          {format(new Date(entry.date), 'hh:mm a')}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isPayment ? (
                              entry.paymentType === 'MONEY_IN' ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                                  <ArrowDownLeft className="w-3 h-3" /> Payment In
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
                                  <ArrowUpRight className="w-3 h-3" /> Payment Out
                                </span>
                              )
                            ) : isCustomer ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/60">
                                <FileText className="w-3 h-3" /> Sales Invoice
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/60">
                                <ShoppingBag className="w-3 h-3" /> Purchase Bill
                              </span>
                            )}
                            {isPayment && entry.paymentMode && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                                {entry.paymentMode === 'SCRAP' ? 'Battery Scrap (कबाड़)' : entry.paymentMode}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-md block" title={description}>
                            {description}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="font-mono text-[11px]">
                          {entry.invoiceNumber || entry.referenceId || '-'}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-xs font-semibold text-red-600">
                        {billAmount > 0 ? formatCurrency(billAmount) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-xs font-semibold text-emerald-600">
                        {paidAmount > 0 ? formatCurrency(paidAmount) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-xs font-bold">
                        {formatCurrency(entry.runningBalance)}
                      </TableCell>
                      <TableCell className="text-center whitespace-nowrap">
                        {isPayment ? (
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-blue-600"
                              onClick={() => ctrl.handleOpenEditPayment(entry)}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-red-500"
                              onClick={() => ctrl.handleDeletePayment(eid)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-slate-300 text-xs">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>

            {ctrl.filteredLedger.length > 0 && (
              <TableFooter className="bg-slate-50/90 dark:bg-slate-900/90 border-t-2 font-medium">
                <TableRow>
                  <TableCell colSpan={3} className="text-xs font-bold uppercase">
                    Period Total Summary ({ctrl.filteredLedger.length} entries)
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold text-red-600">
                    {formatCurrency(totalDebit)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold text-emerald-600">
                    {formatCurrency(totalCredit)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-extrabold">
                    {formatCurrency(closingBalance)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
      </div>

      <PartyLedgerStatementModal ctrl={ctrl} />
      <PartyLedgerPaymentDialogs ctrl={ctrl} />
    </div>
  );
}
