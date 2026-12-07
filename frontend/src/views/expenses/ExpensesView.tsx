import type { FormEvent } from 'react';
import { format } from 'date-fns';
import { Edit, Loader2, PieChart, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { ExpenseFormState } from '../../controllers/useExpensesController';

export interface ExpensesViewProps {
  expenses: any[];
  categories: any[];
  isExpenseModalOpen: boolean;
  setIsExpenseModalOpen: (open: boolean) => void;
  isCategoryModalOpen: boolean;
  setIsCategoryModalOpen: (open: boolean) => void;
  editingExpense: any;
  formData: ExpenseFormState;
  setFormData: (val: ExpenseFormState) => void;
  newCategoryName: string;
  setNewCategoryName: (val: string) => void;
  isSubmitting: boolean;
  isSubmittingCat: boolean;
  handleAddCategory: () => void;
  handleSaveExpense: (e: FormEvent) => void;
  handleDeleteExpense: (id: string) => void;
  openNewExpenseModal: () => void;
  openEditExpenseModal: (expense: any) => void;
}

export function ExpensesView({
  expenses,
  categories,
  isExpenseModalOpen,
  setIsExpenseModalOpen,
  isCategoryModalOpen,
  setIsCategoryModalOpen,
  editingExpense,
  formData,
  setFormData,
  newCategoryName,
  setNewCategoryName,
  isSubmitting,
  isSubmittingCat,
  handleAddCategory,
  handleSaveExpense,
  handleDeleteExpense,
  openNewExpenseModal,
  openEditExpenseModal,
}: ExpensesViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Expense Tracking</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsCategoryModalOpen(true)}>
            <PieChart className="w-4 h-4 mr-2" />
            Categories
          </Button>
          <Button onClick={openNewExpenseModal}>
            <Plus className="w-4 h-4 mr-2" />
            Add Expense
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                      No expenses found.
                    </TableCell>
                  </TableRow>
                )}
                {expenses.map((expense) => {
                  const eid = getEntityId(expense);
                  return (
                    <TableRow key={eid}>
                      <TableCell>{format(new Date(expense.date), 'dd MMM yyyy')}</TableCell>
                      <TableCell>{expense.category?.name}</TableCell>
                      <TableCell>{expense.paymentMode}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{expense.notes}</TableCell>
                      <TableCell className="text-right font-semibold">
                        ₹{Number(expense.amount || 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => openEditExpenseModal(expense)}>
                          <Edit className="w-4 h-4 text-blue-500" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteExpense(eid)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isExpenseModalOpen} onOpenChange={setIsExpenseModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingExpense ? 'Edit Expense' : 'Add New Expense'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveExpense} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Category</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                required
              >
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
            <div>
              <label className="text-sm font-medium">Amount (₹)</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Date</label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Payment Mode</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                value={formData.paymentMode}
                onChange={(e) => setFormData({ ...formData, paymentMode: e.target.value })}
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Notes</label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Optional description..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExpenseModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  'Save Expense'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage Expense Categories</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="New Category Name (e.g. Rent)"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <Button onClick={handleAddCategory} disabled={isSubmittingCat}>
                {isSubmittingCat ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
              </Button>
            </div>
            <div className="mt-4 border rounded-md p-4 max-h-60 overflow-y-auto space-y-2">
              {categories.length === 0 && (
                <p className="text-sm text-muted-foreground text-center">No categories yet.</p>
              )}
              {categories.map((c) => (
                <div
                  key={getEntityId(c)}
                  className="flex justify-between items-center text-sm p-2 bg-slate-50 dark:bg-slate-900 rounded"
                >
                  <span>{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
