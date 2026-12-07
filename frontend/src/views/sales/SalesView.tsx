import { Edit2, MessageCircle, Plus, Printer, ReceiptText, Search, Trash2 } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { EmptyState } from '../../components/ui/empty-state';
import { Input } from '../../components/ui/input';
import { TablePagination } from '../../components/ui/pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import WhatsAppShareModal from '../../components/WhatsAppShareModal';
import { formatCurrency, formatIndianDate, getEntityId } from '../../core/utils/formatters';
import type { Sale } from '../../models/types';

export interface SalesViewProps {
  sales: Sale[];
  loading: boolean;
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  page: number;
  setPage: (page: number) => void;
  limit: number;
  setLimit: (limit: number) => void;
  totalPages: number;
  totalRecords: number;
  selectedSaleForWhatsApp: Sale | null;
  setSelectedSaleForWhatsApp: (sale: Sale | null) => void;
  handleDelete: (id: string) => void;
  handleSendWhatsapp: (sale: Sale) => void;
  handleNewSale: () => void;
  handlePrintSale: (id: string) => void;
  handleEditSale: (id: string) => void;
}

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case 'PAID':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800';
    case 'PARTIAL':
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800';
    default:
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800';
  }
};

export function SalesView({
  sales,
  loading,
  searchTerm,
  setSearchTerm,
  page,
  setPage,
  limit,
  setLimit,
  totalPages,
  totalRecords,
  selectedSaleForWhatsApp,
  setSelectedSaleForWhatsApp,
  handleDelete,
  handleSendWhatsapp,
  handleNewSale,
  handlePrintSale,
  handleEditSale,
}: SalesViewProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Sales & Invoices
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage bills, tax invoices, payments & instant prints
          </p>
        </div>

        <Button
          onClick={handleNewSale}
          className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Sale (POS)
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search invoice number, customer name or phone..."
            className="pl-9 bg-white dark:bg-slate-900"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/70 dark:bg-slate-800/50">
              <TableHead>Date</TableHead>
              <TableHead>Invoice No</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                  Loading invoices...
                </TableCell>
              </TableRow>
            ) : sales.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="p-6">
                  <EmptyState
                    icon={ReceiptText}
                    title="No invoices found"
                    subtitle="Create your first POS bill or adjust your search filter."
                    actionLabel="Create Sale"
                    onAction={handleNewSale}
                  />
                </TableCell>
              </TableRow>
            ) : (
              sales.map((sale) => {
                const saleId = getEntityId(sale);
                return (
                  <TableRow
                    key={saleId}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <TableCell className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatIndianDate(sale.createdAt)}
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {sale.invoiceNumber}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {sale.customerId?.name || 'Walk-in Customer'}
                      </div>
                      {sale.customerId?.phone && (
                        <div className="text-xs text-slate-500">{sale.customerId.phone}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px] font-medium">
                        {sale.invoiceType === 'COMPOSITION'
                          ? 'Bill of Supply'
                          : sale.invoiceType === 'NON_GST'
                          ? 'Estimate'
                          : 'Tax Invoice'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(sale.grandTotal)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeVariant(
                          sale.status
                        )}`}
                      >
                        {sale.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Print Invoice"
                          className="h-7 w-7 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
                          onClick={() => handlePrintSale(saleId)}
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit Invoice"
                          className="h-7 w-7 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                          onClick={() => handleEditSale(saleId)}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Send via WhatsApp"
                          className="h-7 w-7 text-green-600 hover:text-green-800 hover:bg-green-50 dark:hover:bg-green-950/50 transition-transform duration-150 active:scale-90 hover:scale-105"
                          onClick={() => handleSendWhatsapp(sale)}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete Invoice"
                          className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/50 transition-transform duration-150 active:scale-90 hover:scale-105"
                          onClick={() => handleDelete(saleId)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      <TablePagination
        currentPage={page}
        totalPages={totalPages}
        totalRecords={totalRecords}
        limit={limit}
        onPageChange={(p) => setPage(p)}
        onLimitChange={(l) => {
          setLimit(l);
          setPage(1);
        }}
      />

      <WhatsAppShareModal
        isOpen={!!selectedSaleForWhatsApp}
        onClose={() => setSelectedSaleForWhatsApp(null)}
        data={selectedSaleForWhatsApp}
        type="sale"
      />
    </div>
  );
}
