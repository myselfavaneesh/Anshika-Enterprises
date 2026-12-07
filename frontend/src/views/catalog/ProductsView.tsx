import type { FormEvent } from 'react';
import { Edit, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { EmptyState } from '../../components/ui/empty-state';
import { Input } from '../../components/ui/input';
import { TablePagination } from '../../components/ui/pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { ProductFormState } from '../../controllers/useProductsController';
import type { Category, Product } from '../../models/types';

export interface ProductsViewProps {
  canViewProfit: boolean;
  products: Product[];
  categories: Category[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (catId: string) => void;
  page: number;
  setPage: (p: number) => void;
  limit: number;
  setLimit: (l: number) => void;
  totalPages: number;
  totalRecords: number;
  isLoading: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isSubmitting: boolean;
  editingId: string | null;
  formData: ProductFormState;
  setFormData: (data: ProductFormState) => void;
  handleGstRateChange: (rate: string) => void;
  handleEdit: (product: Product) => void;
  handleSubmit: (e: FormEvent) => void;
  handleDelete: (id: string) => void;
}

export function ProductsView({
  canViewProfit,
  products,
  categories,
  searchTerm,
  setSearchTerm,
  selectedCategoryFilter,
  setSelectedCategoryFilter,
  page,
  setPage,
  limit,
  setLimit,
  totalPages,
  totalRecords,
  isLoading,
  isOpen,
  setIsOpen,
  isSubmitting,
  editingId,
  formData,
  setFormData,
  handleGstRateChange,
  handleEdit,
  handleSubmit,
  handleDelete,
}: ProductsViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Products</h2>
          <p className="text-sm text-slate-500 mt-1">Manage catalog items, pricing, HSN & serial tracking</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" /> Add Product
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit Product' : 'Add New Product'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">SKU</label>
                  <Input
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    disabled={!!editingId}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    required
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  >
                    <option value="">Select Category...</option>
                    {categories.map((c) => {
                      const cid = getEntityId(c);
                      return (
                        <option key={cid} value={cid}>
                          {c.name}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">HSN Code</label>
                  <Input
                    value={formData.hsnCode}
                    onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                    placeholder="e.g. 8507 (Battery)"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Unit (UoM)</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  >
                    <option value="PC">PC (Piece)</option>
                    <option value="NOS">NOS (Numbers)</option>
                    <option value="SET">SET</option>
                    <option value="KG">KG (Kilogram)</option>
                    <option value="MTR">MTR (Meter)</option>
                    <option value="LTR">LTR (Litre)</option>
                    <option value="W">W (Watt)</option>
                    <option value="BOX">BOX</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">GST Rate (%)</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={formData.gstRate}
                    onChange={(e) => handleGstRateChange(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Low Stock Threshold</label>
                  <Input
                    type="number"
                    required
                    value={formData.lowStockThreshold}
                    onChange={(e) => setFormData({ ...formData, lowStockThreshold: e.target.value })}
                  />
                </div>
                {canViewProfit && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Purchase Price</label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={formData.purchasePrice}
                      onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Selling Price</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Price Type</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.isGstInclusive ? 'true' : 'false'}
                    onChange={(e) =>
                      setFormData({ ...formData, isGstInclusive: e.target.value === 'true' })
                    }
                  >
                    <option value="true">GST Inclusive</option>
                    <option value="false">GST Exclusive</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Panel Wattage (W)</label>
                  <Input
                    type="number"
                    min="0"
                    required
                    value={formData.wattage}
                    onChange={(e) => setFormData({ ...formData, wattage: e.target.value })}
                    placeholder="e.g. 540 (0 if none)"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tracking Type</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.trackSerials ? 'true' : 'false'}
                    onChange={(e) => setFormData({ ...formData, trackSerials: e.target.value === 'true' })}
                  >
                    <option value="true">Track Serials (Battery/Inverter)</option>
                    <option value="false">Quantity Only (Accessories)</option>
                  </select>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : editingId ? (
                  'Update'
                ) : (
                  'Save'
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col sm:flex-row flex-1 w-full gap-3 sm:items-center">
          <div className="flex flex-1 items-center gap-2 bg-white dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-800 px-3 py-1.5 shadow-sm w-full sm:min-w-[260px] sm:max-w-md">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              placeholder="Search products by name, SKU..."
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

          <div className="w-full sm:w-52 shrink-0">
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm"
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((c) => {
                const cid = getEntityId(c);
                return (
                  <option key={cid} value={cid}>
                    {c.name}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-md border bg-white dark:bg-slate-950 shadow-sm overflow-x-auto">
        <Table className="min-w-[800px]">
          <TableHeader className="sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur z-10 border-b border-slate-200 dark:border-slate-800">
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              {canViewProfit && <TableHead>Purch. Price</TableHead>}
              <TableHead>Sell Price</TableHead>
              <TableHead>HSN Code</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>GST</TableHead>
              <TableHead>Price Type</TableHead>
              <TableHead>Tracking</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: limit }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  <TableCell><div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell><div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                  <TableCell colSpan={canViewProfit ? 8 : 7}><div className="h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></TableCell>
                </TableRow>
              ))
            ) : products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canViewProfit ? 11 : 10} className="p-0">
                  <EmptyState
                    title="No products found"
                    hinglish="Koi product nahi mila"
                    subtitle="Add items to catalog with SKU, HSN, and GST rates for instant POS billing."
                    actionLabel="+ Add First Product"
                    onAction={() => setIsOpen(true)}
                    className="border-0 bg-transparent py-12"
                  />
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => {
                const pid = getEntityId(product);
                const catName =
                  typeof product.categoryId === 'object' && product.categoryId !== null
                    ? product.categoryId.name
                    : 'Unknown';
                return (
                  <TableRow key={pid}>
                    <TableCell className="font-medium">{product.sku}</TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell>{catName}</TableCell>
                    {canViewProfit && <TableCell>₹{product.purchasePrice || 0}</TableCell>}
                    <TableCell>₹{product.sellingPrice || 0}</TableCell>
                    <TableCell>{product.hsnCode || '-'}</TableCell>
                    <TableCell>{product.unit || 'PC'}</TableCell>
                    <TableCell>{product.gstRate ? `${product.gstRate}%` : '0%'}</TableCell>
                    <TableCell>{product.isGstInclusive ? 'Inclusive' : 'Exclusive'}</TableCell>
                    <TableCell>{product.trackSerials ? 'Serialized' : 'Quantity'}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(product)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500"
                          onClick={() => handleDelete(pid)}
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
    </div>
  );
}
