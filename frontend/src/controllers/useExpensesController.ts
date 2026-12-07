import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { ExpenseModel } from '../models';

export interface ExpenseFormState {
  categoryId: string;
  amount: string;
  date: string;
  paymentMode: string;
  notes: string;
}

export function useExpensesController() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [formData, setFormData] = useState<ExpenseFormState>({
    categoryId: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    paymentMode: 'CASH',
    notes: '',
  });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingCat, setIsSubmittingCat] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [expRes, catRes] = await Promise.all([
        ExpenseModel.list(),
        ExpenseModel.listCategories(),
      ]);
      setExpenses(Array.isArray(expRes) ? expRes : (expRes as any)?.data || []);
      setCategories(Array.isArray(catRes) ? catRes : (catRes as any)?.data || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to fetch expenses'));
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    setIsSubmittingCat(true);
    try {
      await ExpenseModel.createCategory({ name: newCategoryName.trim() });
      setNewCategoryName('');
      toast.success('Expense category added');
      await fetchData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to add category'));
    } finally {
      setIsSubmittingCat(false);
    }
  };

  const handleSaveExpense = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        amount: parseFloat(formData.amount),
      };
      if (editingExpense) {
        await ExpenseModel.update(getEntityId(editingExpense), payload);
        toast.success('Expense updated');
      } else {
        await ExpenseModel.create(payload);
        toast.success('Expense saved');
      }
      setIsExpenseModalOpen(false);
      await fetchData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save expense'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
      await ExpenseModel.remove(id);
      toast.success('Expense deleted');
      await fetchData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete expense'));
    }
  };

  const openNewExpenseModal = () => {
    if (categories.length === 0) {
      toast.error('Please create an expense category first');
      setIsCategoryModalOpen(true);
      return;
    }
    setEditingExpense(null);
    setFormData({
      categoryId: getEntityId(categories[0]),
      amount: '',
      date: new Date().toISOString().split('T')[0],
      paymentMode: 'CASH',
      notes: '',
    });
    setIsExpenseModalOpen(true);
  };

  const openEditExpenseModal = (expense: any) => {
    setEditingExpense(expense);
    setFormData({
      categoryId: expense.categoryId,
      amount: String(expense.amount),
      date: expense.date ? String(expense.date).split('T')[0] : new Date().toISOString().split('T')[0],
      paymentMode: expense.paymentMode || 'CASH',
      notes: expense.notes || '',
    });
    setIsExpenseModalOpen(true);
  };

  return {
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
  };
}
