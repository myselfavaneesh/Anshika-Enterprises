import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CircleDot,
  FileText,
  Hash,
  Loader2,
  MapPin,
  Package,
  Phone,
  ScanBarcode,
  Search,
  ShoppingCart,
  Truck,
  User,
  Warehouse,
  XCircle,
} from 'lucide-react';
import { BarcodeScanner } from '../../components/BarcodeScanner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import type { SerialLookupController } from '../../controllers/useSerialLookupController';

function formatDate(dateStr: string) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatMoney(amount: number | null | undefined) {
  if (amount === null || amount === undefined) return '—';
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getStatusConfig(status: string) {
  switch (status) {
    case 'IN_STOCK':
      return {
        label: 'In Stock',
        color:
          'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        icon: CheckCircle2,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'SOLD':
      return {
        label: 'Sold',
        color:
          'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        icon: ShoppingCart,
        iconColor: 'text-blue-600 dark:text-blue-400',
      };
    case 'DEFECTIVE':
      return {
        label: 'Defective',
        color:
          'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800',
        icon: XCircle,
        iconColor: 'text-red-600 dark:text-red-400',
      };
    case 'RETURNED':
      return {
        label: 'Returned',
        color:
          'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        icon: AlertTriangle,
        iconColor: 'text-amber-600 dark:text-amber-400',
      };
    default:
      return {
        label: status,
        color:
          'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
        icon: CircleDot,
        iconColor: 'text-slate-500',
      };
  }
}

export function SerialLookupView({ ctrl }: { ctrl: SerialLookupController }) {
  const { result, canViewProfit } = ctrl;
  const statusConfig = result ? getStatusConfig(result.status) : null;
  const StatusIcon = statusConfig?.icon || CircleDot;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Serial Number Lookup
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Search any serial number to check status, purchase & sale details
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              autoFocus
              type="text"
              placeholder="Enter serial number..."
              value={ctrl.query}
              onChange={(e) => ctrl.setQuery(e.target.value)}
              onKeyDown={ctrl.handleKeyDown}
              className="pl-10 h-11 text-sm rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50"
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => ctrl.setShowScanner(true)}
              variant="outline"
              className="h-11 px-4 rounded-xl"
            >
              <ScanBarcode className="h-4 w-4 mr-1.5" />
              <span className="hidden sm:inline">Scan</span>
            </Button>
            <Button
              onClick={() => ctrl.handleSearch()}
              disabled={ctrl.loading || !ctrl.query.trim()}
              className="h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              {ctrl.loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : (
                <Search className="h-4 w-4 mr-1.5" />
              )}
              Search
            </Button>
          </div>
        </div>
      </div>

      {ctrl.showScanner && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => ctrl.setShowScanner(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl p-4 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Scan Serial Number</h3>
            <BarcodeScanner onScan={ctrl.handleScanResult} />
          </div>
        </div>
      )}

      {ctrl.loading && (
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-12 shadow-sm flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Searching serial number...</p>
        </div>
      )}

      {!ctrl.loading && ctrl.notFound && (
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-10 sm:p-12 shadow-sm flex flex-col items-center justify-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center mb-1">
            <XCircle className="h-7 w-7 text-red-500" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Serial Number Not Found</h3>
          <p className="text-sm text-slate-500 text-center max-w-sm">
            No product unit found with serial number "
            <span className="font-semibold text-slate-700 dark:text-slate-300">{ctrl.query}</span>".
          </p>
        </div>
      )}

      {!ctrl.loading && !result && !ctrl.notFound && !ctrl.searched && (
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-10 sm:p-16 shadow-sm flex flex-col items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center mb-2">
            <ScanBarcode className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Search a Serial Number</h3>
          <p className="text-sm text-slate-500 text-center max-w-md">
            Enter or scan a serial number to check if the product is in stock or sold. View complete history.
          </p>
        </div>
      )}

      {!ctrl.loading && result && statusConfig && (
        <div className="space-y-4">
          <div className="relative overflow-hidden bg-white dark:bg-slate-900 border rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                <StatusIcon className={`h-7 w-7 ${statusConfig.iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight font-mono">
                    {result.serialNumber}
                  </h2>
                  <Badge className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 border ${statusConfig.color}`}>
                    {statusConfig.label}
                  </Badge>
                </div>
                <p className="text-sm text-slate-500">
                  {result.status === 'IN_STOCK' && 'This product is currently available in stock'}
                  {result.status === 'SOLD' && 'This product has been sold to a customer'}
                  {result.status === 'DEFECTIVE' && 'This product is marked as defective'}
                  {result.status === 'RETURNED' && 'This product has been returned'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2.5 mb-4">
                <Package className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-bold">Product Details</h3>
              </div>
              <div className="space-y-3">
                <InfoRow icon={Package} label="Product" value={result.product?.name || '—'} />
                <InfoRow icon={Hash} label="SKU" value={result.product?.sku || '—'} mono />
                <InfoRow icon={FileText} label="HSN Code" value={result.product?.hsnCode || '—'} mono />
                <InfoRow icon={CircleDot} label="Category" value={result.product?.category?.name || '—'} />
                {result.warehouse && (
                  <InfoRow icon={Warehouse} label="Warehouse" value={result.warehouse.name} />
                )}
                {canViewProfit && result.purchasePrice !== null && result.purchasePrice !== undefined && (
                  <InfoRow icon={FileText} label="Purchase Price" value={formatMoney(result.purchasePrice)} highlight />
                )}
                {result.batchNumber && <InfoRow icon={Hash} label="Batch" value={result.batchNumber} mono />}
              </div>
            </div>

            {canViewProfit && (
              <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <Truck className="h-4 w-4 text-amber-600" />
                  <h3 className="text-sm font-bold">Purchase Info</h3>
                </div>
                {result.purchaseInfo ? (
                  <div className="space-y-3">
                    <InfoRow icon={Calendar} label="Purchase Date" value={formatDate(result.purchaseInfo.purchaseDate)} />
                    <InfoRow icon={FileText} label="Invoice No." value={result.purchaseInfo.invoiceNumber || '—'} mono />
                    {result.purchaseInfo.supplier && (
                      <>
                        <InfoRow icon={User} label="Supplier" value={result.purchaseInfo.supplier.name || '—'} />
                        {result.purchaseInfo.supplier.phone && (
                          <InfoRow icon={Phone} label="Phone" value={result.purchaseInfo.supplier.phone} />
                        )}
                      </>
                    )}
                    {result.purchaseInfo.grandTotal && (
                      <InfoRow icon={FileText} label="Invoice Total" value={formatMoney(result.purchaseInfo.grandTotal)} highlight />
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No purchase info available • Added on {formatDate(result.createdAt)}
                  </p>
                )}
              </div>
            )}

            <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2.5 mb-4">
                <ShoppingCart className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold">{result.status === 'SOLD' ? 'Sale Details' : 'Stock Status'}</h3>
              </div>
              {result.saleInfo ? (
                <div className="space-y-3">
                  <InfoRow icon={Calendar} label="Sale Date" value={formatDate(result.saleInfo.saleDate)} />
                  <InfoRow icon={FileText} label="Invoice No." value={result.saleInfo.invoiceNumber || '—'} mono />
                  <InfoRow icon={FileText} label="Doc Type" value={result.saleInfo.documentType || '—'} />
                  {result.saleInfo.customer && (
                    <>
                      <InfoRow icon={User} label="Customer" value={result.saleInfo.customer.name || '—'} />
                      {result.saleInfo.customer.phone && (
                        <InfoRow icon={Phone} label="Phone" value={result.saleInfo.customer.phone} />
                      )}
                      {result.saleInfo.customer.address && (
                        <InfoRow icon={MapPin} label="Address" value={result.saleInfo.customer.address} />
                      )}
                    </>
                  )}
                  {result.saleInfo.grandTotal && (
                    <InfoRow icon={FileText} label="Invoice Total" value={formatMoney(result.saleInfo.grandTotal)} highlight />
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-6 text-center">
                  {result.status === 'IN_STOCK' ? 'Available in Stock' : 'No sale record found'}
                </p>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2.5 mb-4">
              <Calendar className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold">Timeline</h3>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="font-bold">Purchased / Added to Stock</p>
                <p className="text-slate-400">{formatDate(result.purchaseInfo?.purchaseDate || result.createdAt)}</p>
              </div>
              {result.saleInfo && (
                <div>
                  <p className="font-bold">Sold to Customer ({result.saleInfo.customer?.name})</p>
                  <p className="text-slate-400">
                    {formatDate(result.saleInfo.saleDate)} • #{result.saleInfo.invoiceNumber}
                  </p>
                </div>
              )}
              <div>
                <p className="font-bold">Current Status: {statusConfig.label}</p>
                <p className="text-slate-400">{formatDate(result.updatedAt)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  mono,
  highlight,
}: {
  icon: any;
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="h-3.5 w-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
        <p
          className={`text-xs mt-0.5 truncate ${
            highlight
              ? 'font-bold text-indigo-600 dark:text-indigo-400'
              : mono
              ? 'font-mono font-semibold'
              : 'font-semibold'
          }`}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
