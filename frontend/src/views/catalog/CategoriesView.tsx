import type { FormEvent } from 'react';
import { AlertCircle, Edit, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { Category } from '../../models/types';

export interface CategoriesViewProps {
  filteredCategories: Category[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isSubmitting: boolean;
  editingId: string | null;
  formData: { name: string; description: string };
  setFormData: (val: { name: string; description: string }) => void;
  error: string | null;
  setError: (err: string | null) => void;
  dialogError: string | null;
  handleEdit: (cat: Category) => void;
  handleSubmit: (e: FormEvent) => void;
  handleDelete: (id: string, name: string) => void;
}

export function CategoriesView({
  filteredCategories,
  searchTerm,
  setSearchTerm,
  isOpen,
  setIsOpen,
  isSubmitting,
  editingId,
  formData,
  setFormData,
  error,
  setError,
  dialogError,
  handleEdit,
  handleSubmit,
  handleDelete,
}: CategoriesViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Categories</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage product categories and types for your inventory
          </p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto shadow-sm hover:shadow-md transition-all duration-200">
              <Plus className="mr-2 h-4 w-4" /> Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">
                {editingId ? 'Edit Category' : 'Add New Category'}
              </DialogTitle>
            </DialogHeader>
            {dialogError && (
              <div className="flex items-center gap-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 p-3 rounded-md text-sm mt-2 border border-red-100 dark:border-red-900/30">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <p>{dialogError}</p>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Name</label>
                <Input
                  required
                  placeholder="e.g. Electronics, Office Supplies"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Description</label>
                <textarea
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  placeholder="Optional description of the category"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <Button type="submit" className="w-full mt-2" disabled={isSubmitting}>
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

      {error && (
        <div className="flex items-center justify-between gap-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 p-4 rounded-lg text-sm border border-red-100 dark:border-red-900/30 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-red-500 hover:text-red-700 dark:hover:text-red-300 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 w-full sm:max-w-sm bg-white dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-800 px-3 py-1.5 shadow-sm">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Filter categories..."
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

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm overflow-x-auto">
        <Table className="min-w-[500px]">
          <TableHeader className="bg-slate-50 dark:bg-slate-900/50">
            <TableRow>
              <TableHead className="w-1/3">Name</TableHead>
              <TableHead className="w-1/2">Description</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCategories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-slate-500 dark:text-slate-400">
                  {searchTerm ? 'No matching categories found.' : 'No categories found.'}
                </TableCell>
              </TableRow>
            ) : (
              filteredCategories.map((category) => {
                const cid = getEntityId(category);
                return (
                  <TableRow
                    key={cid}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors duration-150"
                  >
                    <TableCell className="font-semibold text-slate-900 dark:text-white">
                      {category.name}
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-400">
                      {category.description || (
                        <span className="text-slate-300 dark:text-slate-700 italic">No description</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(category)}
                          className="hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          onClick={() => handleDelete(cid, category.name)}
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
    </div>
  );
}
