import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { CategoryModel } from '../models';
import type { Category } from '../models/types';

export function useCategoriesController() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await CategoryModel.list();
      setCategories(res);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch categories. Please try again later.'));
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setFormData({ name: '', description: '' });
    setDialogError(null);
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) resetForm();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setDialogError(null);
    setIsSubmitting(true);
    try {
      if (editingId) {
        await CategoryModel.update(editingId, formData);
      } else {
        await CategoryModel.create(formData);
      }
      setIsOpen(false);
      resetForm();
      await fetchCategories();
    } catch (err) {
      setDialogError(extractApiError(err, 'Failed to save category.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    setError(null);
    if (!confirm(`Are you sure you want to delete the category "${name}"?`)) return;
    try {
      await CategoryModel.remove(id);
      await fetchCategories();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete category.'));
    }
  };

  const handleEdit = (category: Category) => {
    setEditingId(getEntityId(category));
    setFormData({
      name: category.name,
      description: category.description || '',
    });
    setIsOpen(true);
  };

  const filteredCategories = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        Boolean(cat.description && cat.description.toLowerCase().includes(q))
    );
  }, [categories, searchTerm]);

  return {
    categories,
    filteredCategories,
    searchTerm,
    setSearchTerm,
    isOpen,
    setIsOpen: handleOpenChange,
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
  };
}
