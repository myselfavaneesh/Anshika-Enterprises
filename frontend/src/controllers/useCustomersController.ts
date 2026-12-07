import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { CustomerModel } from '../models';
import type { Customer } from '../models/types';

export interface SimpleCustomerFormData {
  name: string;
  phone: string;
  email: string;
  address: string;
  gstNumber: string;
  state: string;
  stateCode: string;
}

const initialCustomerForm: SimpleCustomerFormData = {
  name: '',
  phone: '',
  email: '',
  address: '',
  gstNumber: '',
  state: '',
  stateCode: '',
};

export function useCustomersController() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<SimpleCustomerFormData>(initialCustomerForm);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchCustomers = useCallback(async () => {
    try {
      const list = await CustomerModel.list();
      setCustomers(list);
    } catch (error) {
      toast.error(extractApiError(error, 'Error fetching customers'));
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        Boolean(c.phone && c.phone.toLowerCase().includes(q)) ||
        Boolean(c.address && c.address.toLowerCase().includes(q))
    );
  }, [customers, searchTerm]);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setFormData(initialCustomerForm);
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) resetForm();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      toast.error('Customer name is required');
      return;
    }
    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone?.trim() || null,
        email: formData.email?.trim() || null,
        address: formData.address?.trim() || null,
        gstNumber: formData.gstNumber?.trim() || null,
        state: formData.state?.trim() || null,
        stateCode: formData.stateCode?.trim() || null,
      };
      if (editingId) {
        await CustomerModel.update(editingId, payload);
        toast.success('Customer updated');
      } else {
        await CustomerModel.create(payload);
        toast.success('Customer created');
      }
      setIsOpen(false);
      resetForm();
      await fetchCustomers();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to save customer'));
    }
  };

  const handleEdit = (customer: Customer) => {
    setEditingId(getEntityId(customer));
    setFormData({
      name: customer.name,
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
      gstNumber: customer.gstNumber || '',
      state: customer.state || '',
      stateCode: customer.stateCode || '',
    });
    setIsOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    try {
      await CustomerModel.remove(id);
      toast.success('Customer deleted');
      await fetchCustomers();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to delete customer'));
    }
  };

  const handleExportVCF = () => {
    const vcfData = customers
      .filter((c) => c.phone)
      .map(
        (c) => `BEGIN:VCARD\nVERSION:3.0\nFN:${c.name}\nTEL;TYPE=CELL:${c.phone}\nEND:VCARD`
      )
      .join('\n');
    if (!vcfData) {
      toast.error('No customers with phone numbers found.');
      return;
    }
    const blob = new Blob([vcfData], { type: 'text/vcard' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'customers_contacts.vcf';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyNumbers = () => {
    const numbers = customers
      .filter((c) => c.phone)
      .map((c) => c.phone)
      .join(', ');
    if (numbers) {
      navigator.clipboard.writeText(numbers);
      toast.success('Copied all phone numbers to clipboard!');
    } else {
      toast.error('No phone numbers found.');
    }
  };

  return {
    filteredCustomers,
    isOpen,
    setIsOpen: handleOpenChange,
    editingId,
    formData,
    setFormData,
    searchTerm,
    setSearchTerm,
    handleSubmit,
    handleEdit,
    handleDelete,
    handleExportVCF,
    handleCopyNumbers,
  };
}

export type CustomersController = ReturnType<typeof useCustomersController>;
