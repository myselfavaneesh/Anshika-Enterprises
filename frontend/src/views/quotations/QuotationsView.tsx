import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit,
  FileOutput,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import WhatsAppShareModal from '../../components/WhatsAppShareModal';
import { formatShortCurrency, getEntityId } from '../../core/utils/formatters';
import type { Quotation } from '../../models/types';

export interface QuotationsViewProps {
  quotations: Quotation[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  expiringSoon: boolean;
  setExpiringSoon: (val: boolean) => void;
  page: number;
  setPage: (fn: number | ((p: number) => number)) => void;
  limit: number;
  setLimit: (val: number) => void;
  totalPages: number;
  isLoading: boolean;
  selectedQuotationForWhatsApp: Quotation | null;
  setSelectedQuotationForWhatsApp: (q: Quotation | null) => void;
  handleUpdateStatus: (id: string, status: string) => void;
  handlePrintQuotation: (id: string) => void;
  handleSendWhatsapp: (q: Quotation) => void;
  handleDelete: (id: string) => void;
  handleConvertToInvoice: (id: string) => void;
}

export function QuotationsView({
  quotations,
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  expiringSoon,
  setExpiringSoon,
  page,
  setPage,
  limit,
  setLimit,
  totalPages,
  isLoading,
  selectedQuotationForWhatsApp,
  setSelectedQuotationForWhatsApp,
  handleUpdateStatus,
  handlePrintQuotation,
  handleSendWhatsapp,
  handleDelete,
  handleConvertToInvoice,
}: QuotationsViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Quotations</h2>
        <Button asChild className="w-full sm:w-auto">
          <Link to="/quotations/new">
            <Plus className="mr-2 h-4 w-4" /> New Quotation
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-4 w-full">
        <div className="flex flex-1 items-center gap-2 bg-white dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-800 px-3 py-1.5 shadow-sm max-w-lg w-full">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search quotations by # or customer name/phone..."
            className="flex-1 bg-transparent border-0 outline-none text-sm p-0.5 placeholder-slate-400 focus:ring-0 focus:ring-offset-0"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="text-slate-400 hover:text-slate-600">
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <select
          className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm shadow-sm outline-none"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SENT">Sent</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 bg-orange-50 px-3 py-1.5 rounded-md border border-orange-200 cursor-pointer">
          <input
            type="checkbox"
            checked={expiringSoon}
            onChange={(e) => setExpiringSoon(e.target.checked)}
            className="rounded border-orange-400 text-orange-600 focus:ring-orange-500"
          />
          Expiring Soon
        </label>
      </div>

      <div className="rounded-md border bg-white dark:bg-slate-950 overflow-x-auto">
        <Table className="min-w-[800px]">
          <TableHeader>
            <TableRow>
              <TableHead>Quotation #</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Valid Until</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
              <TableHead className="text-right">Discount</TableHead>
              <TableHead className="text-right">Tax</TableHead>
              <TableHead className="text-right">Grand Total</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: limit }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  <TableCell><div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                  <TableCell><div className="h-4 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                  <TableCell><div className="h-4 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                  <TableCell><div className="h-4 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                  <TableCell><div className="h-8 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : quotations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-slate-500">
                  No quotations found.
                </TableCell>
              </TableRow>
            ) : (
              quotations.map((quotation) => {
                const qid = getEntityId(quotation);
                const taxTotal =
                  Number(quotation.cgstAmount || 0) +
                    Number(quotation.sgstAmount || 0) +
                    Number((quotation as any).igstAmount || 0) ||
                  Number(quotation.taxAmount || 0);
                return (
                  <TableRow key={qid}>
                    <TableCell className="font-medium">{quotation.quotationNumber}</TableCell>
                    <TableCell>{new Date(quotation.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {quotation.customerId
                        ? `${quotation.customerId.name} (${quotation.customerId.phone || 'No Phone'})`
                        : 'Unknown'}
                    </TableCell>
                    <TableCell>
                      {quotation.validUntil ? (
                        <span
                          className={
                            new Date(quotation.validUntil) < new Date()
                              ? 'text-red-600 font-medium'
                              : 'text-slate-600'
                          }
                        >
                          {new Date(quotation.validUntil).toLocaleDateString()}
                        </span>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <select
                        className={`text-xs font-semibold px-2 py-1 rounded-full border outline-none ${
                          quotation.status === 'ACCEPTED'
                            ? 'bg-green-100 text-green-800 border-green-200'
                            : quotation.status === 'REJECTED'
                            ? 'bg-red-100 text-red-800 border-red-200'
                            : quotation.status === 'SENT'
                            ? 'bg-blue-100 text-blue-800 border-blue-200'
                            : 'bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                        value={quotation.status || 'DRAFT'}
                        onChange={(e) => handleUpdateStatus(qid, e.target.value)}
                      >
                        <option value="DRAFT">DRAFT</option>
                        <option value="SENT">SENT</option>
                        <option value="ACCEPTED">ACCEPTED</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">{formatShortCurrency(quotation.subtotal)}</TableCell>
                    <TableCell className="text-right">{formatShortCurrency(quotation.discount)}</TableCell>
                    <TableCell className="text-right">{formatShortCurrency(taxTotal)}</TableCell>
                    <TableCell className="text-right font-bold text-primary">
                      {formatShortCurrency(quotation.grandTotal)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Print Quotation"
                          onClick={() => handlePrintQuotation(qid)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Convert to Invoice"
                          className="text-purple-600 hover:text-purple-800"
                          onClick={() => handleConvertToInvoice(qid)}
                        >
                          <FileOutput className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Send via WhatsApp"
                          className="text-green-600 hover:text-green-800"
                          onClick={() => handleSendWhatsapp(quotation)}
                        >
                          <MessageCircle className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Edit Quotation" asChild>
                          <Link to={`/quotations/${qid}/edit`}>
                            <Edit className="h-4 w-4 text-blue-500 hover:text-blue-700" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete Quotation"
                          className="text-red-500 hover:text-red-700"
                          onClick={() => handleDelete(qid)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>Show</span>
          <select
            className="h-8 rounded-md border border-input bg-background px-2 text-sm shadow-sm"
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span>
            entries | Page {page} of {totalPages}
          </span>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}
      </div>

      <WhatsAppShareModal
        isOpen={!!selectedQuotationForWhatsApp}
        onClose={() => setSelectedQuotationForWhatsApp(null)}
        data={selectedQuotationForWhatsApp}
        type="quotation"
      />
    </div>
  );
}
