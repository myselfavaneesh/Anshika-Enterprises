import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Flame,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { formatCurrency, getEntityId } from '../../core/utils/formatters';
import type { DashboardDateFilter } from '../../controllers/useDashboardController';
import type { DashboardStats, User } from '../../models/types';

export interface DashboardViewProps {
  user: User | null;
  canViewProfit: boolean;
  dateFilter: DashboardDateFilter;
  setDateFilter: (filter: DashboardDateFilter) => void;
  customStartDate: string;
  setCustomStartDate: (val: string) => void;
  customEndDate: string;
  setCustomEndDate: (val: string) => void;
  stats: DashboardStats | null;
  loading: boolean;
  refresh: () => void;
}

const FILTER_OPTIONS: Array<{ id: DashboardDateFilter; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: '7 Days' },
  { id: 'month', label: 'This Month' },
  { id: '30days', label: '30 Days' },
  { id: 'all', label: 'All Time' },
  { id: 'custom', label: 'Custom' },
];

export function DashboardView({
  user,
  canViewProfit,
  dateFilter,
  setDateFilter,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  stats,
  loading,
  refresh,
}: DashboardViewProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Date Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Business Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Welcome back, <span className="font-semibold text-indigo-600 dark:text-indigo-400">{user?.name || 'User'}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  dateFilter === opt.id
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {dateFilter === 'custom' && (
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <Input
                type="date"
                className="h-7 text-xs w-32 border-0 p-0 focus-visible:ring-0"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
              />
              <span className="text-xs text-slate-400">to</span>
              <Input
                type="date"
                className="h-7 text-xs w-32 border-0 p-0 focus-visible:ring-0"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
            </div>
          )}

          <Button variant="outline" size="icon" className="h-9 w-9" onClick={refresh} title="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200/80 dark:border-slate-800 shadow-soft">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Filtered Revenue
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <div className="h-8 w-32 shimmer rounded-lg" />
            ) : (
              <>
                <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(stats.filteredRevenue)}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Today: {formatCurrency(stats.todaysSales)}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {canViewProfit ? (
          <Card className="border-slate-200/80 dark:border-slate-800 shadow-soft">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Gross Profit
              </CardTitle>
              <ArrowUpRight className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              {loading || !stats ? (
                <div className="h-8 w-32 shimmer rounded-lg" />
              ) : (
                <>
                  <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(stats.filteredProfit)}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Taxable Base: {formatCurrency(stats.totalTaxableSales)}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-slate-200/80 dark:border-slate-800 shadow-soft">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Stock Units
              </CardTitle>
              <Package className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              {loading || !stats ? (
                <div className="h-8 w-24 shimmer rounded-lg" />
              ) : (
                <>
                  <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {stats.totalUnitsInStock ?? 0} units
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Catalog: {stats.totalProducts} SKUs
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="border-slate-200/80 dark:border-slate-800 shadow-soft">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {canViewProfit ? 'Stock Valuation' : 'Total Products'}
            </CardTitle>
            <Package className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <div className="h-8 w-32 shimmer rounded-lg" />
            ) : canViewProfit ? (
              <>
                <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(stats.totalInventoryValue)}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {stats.totalProducts} SKUs ({stats.totalUnitsInStock ?? 0} units)
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {stats.totalProducts} SKUs
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Low Stock Alerts: {stats.lowStockProducts?.length || 0}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800 shadow-soft">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Receivables / Month
            </CardTitle>
            <Users className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <div className="h-8 w-32 shimmer rounded-lg" />
            ) : (
              <>
                <div className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  {formatCurrency(stats.totalCustomerOutstanding)}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  All-Time Sales: {formatCurrency(stats.totalSales)}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart */}
      <Card className="border border-slate-200/80 dark:border-slate-800 shadow-soft">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <TrendingUp className="h-4 w-4 text-indigo-500" />
            {canViewProfit ? 'Sales & Profit Trend' : 'Sales Trend'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            {loading || !stats ? (
              <div className="h-full w-full shimmer rounded-xl" />
            ) : stats.chartData && stats.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.6} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(val) => {
                      const d = new Date(val);
                      return `${d.getDate()}/${d.getMonth() + 1}`;
                    }}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    tickFormatter={(val) => `₹${val}`}
                  />
                  <RechartsTooltip
                    formatter={(value: any) => [`₹${Number(value).toFixed(2)}`, undefined]}
                    labelFormatter={(label) => `Date: ${label}`}
                    contentStyle={{
                      background: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                      fontSize: '12px',
                      boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    name="Sales"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                  {canViewProfit && (
                    <Line
                      type="monotone"
                      dataKey="profit"
                      name="Gross Profit"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400 dark:text-slate-600 flex-col gap-2">
                <TrendingUp className="h-8 w-8 opacity-30" />
                <p className="text-xs font-medium">No sales recorded for the selected timeframe</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Bottom Grid: Trending Products, Low Stock & Recent Invoices */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border border-slate-200/80 dark:border-slate-800 shadow-soft">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80 flex flex-row items-center justify-between">
            <CardTitle className="flex items-center text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              <Flame className="mr-2 h-4 w-4 text-orange-500" />
              Trending Products
            </CardTitle>
            {!loading && stats && stats.trendingProducts && stats.trendingProducts.length > 0 && (
              <span className="text-[10px] bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 rounded-full px-2 py-0.5 font-bold border border-orange-200/80 dark:border-orange-900/40">
                Top {stats.trendingProducts.length}
              </span>
            )}
          </CardHeader>
          <CardContent className="pt-2">
            {loading || !stats ? (
              <div className="space-y-3 pt-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-11 shimmer rounded-xl" />
                ))}
              </div>
            ) : !stats.trendingProducts || stats.trendingProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
                <Flame className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-xs font-medium">No sales data yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-100 dark:border-slate-800">
                      <TableHead className="text-[11px] font-bold uppercase text-slate-400 w-8">#</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase text-slate-400">Product</TableHead>
                      <TableHead className="text-right text-[11px] font-bold uppercase text-slate-400">Sold</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.trendingProducts.map((item: any) => (
                      <TableRow
                        key={item.productId}
                        className="border-slate-100 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <TableCell className="py-2.5 w-8">
                          <span
                            className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                              item.rank === 1
                                ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                                : item.rank === 2
                                ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                : item.rank === 3
                                ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {item.rank}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5">
                          <p className="font-semibold text-xs text-slate-800 dark:text-white truncate max-w-[140px]">
                            {item.productName}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</p>
                        </TableCell>
                        <TableCell className="text-right py-2.5">
                          <p className="text-xs font-bold text-orange-600 dark:text-orange-400 font-mono tabular-nums">
                            {item.totalQtySold} units
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            ₹{(item.sellingPrice || 0).toLocaleString('en-IN')}
                          </p>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-slate-200/80 dark:border-slate-800 shadow-soft">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80 flex flex-row items-center justify-between">
            <CardTitle className="flex items-center text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              <AlertTriangle className="mr-2 h-4 w-4 text-amber-500" />
              Low Stock Alerts
            </CardTitle>
            {!loading && stats && stats.lowStockProducts.length > 0 && (
              <span className="text-[10px] bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 rounded-full px-2 py-0.5 font-bold border border-red-200/80 dark:border-red-900/40">
                {stats.lowStockProducts.length} items
              </span>
            )}
          </CardHeader>
          <CardContent className="pt-4">
            {loading || !stats ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-11 shimmer rounded-xl" />
                ))}
              </div>
            ) : stats.lowStockProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-emerald-600 dark:text-emerald-400">
                <Package className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-xs font-semibold">Inventory levels are healthy</p>
              </div>
            ) : (
              <div className="space-y-2">
                {stats.lowStockProducts.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800 px-3.5 py-2.5 transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-900"
                  >
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-white">
                        {item.product?.name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        SKU: {item.product?.sku}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-red-600 dark:text-red-400 font-mono">
                        {item.currentStock} left
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        Threshold: {item.product?.lowStockThreshold}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-slate-200/80 dark:border-slate-800 shadow-soft">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-indigo-500" />
              Recent Invoices
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            {loading || !stats ? (
              <div className="space-y-3 pt-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-11 shimmer rounded-xl" />
                ))}
              </div>
            ) : stats.recentSales.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
                <ShoppingCart className="h-8 w-8 mb-2 opacity-40" />
                <p className="text-xs font-medium">No recent transactions recorded</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-100 dark:border-slate-800">
                      <TableHead className="text-[11px] font-bold uppercase text-slate-400">Invoice</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase text-slate-400">Customer</TableHead>
                      <TableHead className="text-right text-[11px] font-bold uppercase text-slate-400">Amount</TableHead>
                      {canViewProfit && (
                        <TableHead className="text-right text-[11px] font-bold uppercase text-slate-400">
                          Profit
                        </TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentSales.map((sale) => {
                      const grandTotalNum = Number(sale.grandTotal || 0);
                      const profitNum = Number(sale.profit || 0);
                      return (
                        <TableRow
                          key={getEntityId(sale)}
                          className="border-slate-100 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <TableCell className="font-semibold text-indigo-600 dark:text-indigo-400 text-xs py-2.5 font-mono">
                            {sale.invoiceNumber}
                          </TableCell>
                          <TableCell className="text-xs py-2.5 text-slate-700 dark:text-slate-300 font-medium truncate max-w-[120px]">
                            {sale.customerId?.name || 'Walk-in'}
                          </TableCell>
                          <TableCell className="text-right text-xs py-2.5 font-semibold font-mono tabular-nums">
                            ₹{grandTotalNum.toFixed(2)}
                          </TableCell>
                          {canViewProfit && (
                            <TableCell
                              className={`text-right font-bold text-xs py-2.5 font-mono tabular-nums ${
                                profitNum > 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : profitNum < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {profitNum >= 0 ? '+' : ''}₹{profitNum.toFixed(2)}
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
