import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { CustomerModel, SupplierModel } from '../models';
import type { Customer, Supplier } from '../models/types';

export const INDIAN_STATES = [
  { name: 'Jammu and Kashmir', code: '01' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Punjab', code: '03' },
  { name: 'Chandigarh', code: '04' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'Haryana', code: '06' },
  { name: 'Delhi', code: '07' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Bihar', code: '10' },
  { name: 'Sikkim', code: '11' },
  { name: 'Arunachal Pradesh', code: '12' },
  { name: 'Nagaland', code: '13' },
  { name: 'Manipur', code: '14' },
  { name: 'Mizoram', code: '15' },
  { name: 'Tripura', code: '16' },
  { name: 'Meghalaya', code: '17' },
  { name: 'Assam', code: '18' },
  { name: 'West Bengal', code: '19' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Odisha', code: '21' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Gujarat', code: '24' },
  { name: 'Daman and Diu', code: '25' },
  { name: 'Dadra and Nagar Haveli', code: '26' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Karnataka', code: '29' },
  { name: 'Goa', code: '30' },
  { name: 'Lakshadweep', code: '31' },
  { name: 'Kerala', code: '32' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Puducherry', code: '34' },
  { name: 'Andaman and Nicobar Islands', code: '35' },
  { name: 'Telangana', code: '36' },
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Ladakh', code: '38' },
] as const;

export interface PartyFormData {
  name: string;
  phone: string;
  email: string;
  address: string;
  gstNumber: string;
  state: string;
  stateCode: string;
  outstandingBalance: number;
  group: string;
  creditLimit: number | '';
}

const initialPartyForm: PartyFormData = {
  name: '',
  phone: '',
  email: '',
  address: '',
  gstNumber: '',
  state: 'Uttar Pradesh',
  stateCode: '09',
  outstandingBalance: 0,
  group: '',
  creditLimit: '',
};

export const PARTIES_PER_PAGE = 10;

export function usePartiesController() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'customers' | 'suppliers'>('customers');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<PartyFormData>(initialPartyForm);

  const [searchQuery, setSearchQuery] = useState('');
  const [balanceFilter, setBalanceFilter] = useState<'all' | 'outstanding' | 'advance'>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const fetchParties = useCallback(async () => {
    try {
      const [custList, supList] = await Promise.all([
        CustomerModel.list(),
        SupplierModel.list(),
      ]);
      setCustomers(custList);
      setSuppliers(supList);
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to fetch parties'));
    }
  }, []);

  useEffect(() => {
    fetchParties();
  }, [fetchParties]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, balanceFilter]);

  const applyFilters = useCallback(
    (party: Customer | Supplier) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        party.name?.toLowerCase().includes(q) || Boolean(party.phone?.includes(searchQuery));
      if (!matchesSearch) return false;

      const bal = party.outstandingBalance || 0;
      if (balanceFilter === 'outstanding') return bal > 0;
      if (balanceFilter === 'advance') return bal < 0;
      return true;
    },
    [searchQuery, balanceFilter]
  );

  const filteredCustomers = useMemo(
    () => customers.filter(applyFilters),
    [customers, applyFilters]
  );
  const filteredSuppliers = useMemo(
    () => suppliers.filter(applyFilters),
    [suppliers, applyFilters]
  );

  const resetForm = useCallback(() => {
    setEditingId(null);
    setFormData(initialPartyForm);
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsAddModalOpen(open);
    if (!open) resetForm();
  };

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      toast.error('Party name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: formData.name.trim(),
        phone: formData.phone?.trim() || null,
        email: formData.email?.trim() || null,
        address: formData.address?.trim() || null,
        gstNumber: formData.gstNumber?.trim() || null,
        state: formData.state || 'Uttar Pradesh',
        stateCode: formData.stateCode || '09',
        group: formData.group?.trim() || null,
        creditLimit:
          formData.creditLimit !== '' ? Number(formData.creditLimit) : null,
        outstandingBalance: Number(formData.outstandingBalance) || 0,
      };

      const model = activeTab === 'customers' ? CustomerModel : SupplierModel;
      const label = activeTab === 'customers' ? 'Customer' : 'Supplier';

      if (editingId) {
        await model.update(editingId, payload);
        toast.success(`${label} updated successfully`);
      } else {
        await model.create(payload);
        toast.success(`${label} added successfully`);
      }
      setIsAddModalOpen(false);
      resetForm();
      await fetchParties();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to save party'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (party: Customer | Supplier, e: MouseEvent) => {
    e.stopPropagation();
    setEditingId(getEntityId(party));
    setFormData({
      name: party.name,
      phone: party.phone || '',
      email: party.email || '',
      address: party.address || '',
      gstNumber: party.gstNumber || '',
      state: party.state || 'Uttar Pradesh',
      stateCode: party.stateCode || '09',
      group: party.group || '',
      creditLimit: party.creditLimit ?? '',
      outstandingBalance: party.outstandingBalance || 0,
    });
    setIsAddModalOpen(true);
  };

  const handleDelete = async (
    id: string,
    type: 'customers' | 'suppliers',
    e: MouseEvent
  ) => {
    e.stopPropagation();
    const label = type === 'customers' ? 'customer' : 'supplier';
    if (!confirm(`Are you sure you want to delete this ${label}?`)) return;
    try {
      const model = type === 'customers' ? CustomerModel : SupplierModel;
      await model.remove(id);
      toast.success(
        type === 'customers' ? 'Customer deleted successfully' : 'Supplier deleted successfully'
      );
      await fetchParties();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to delete'));
    }
  };

  const handleCall = (party: Customer | Supplier, e: MouseEvent) => {
    e.stopPropagation();
    if (!party.phone) {
      toast.error('This party does not have a phone number saved.');
      return;
    }
    const cleanPhone = party.phone.replace(/[^0-9+]/g, '');
    window.location.href = `tel:${cleanPhone}`;
  };

  const handleSendCommunityInvite = (party: Customer | Supplier, e: MouseEvent) => {
    e.stopPropagation();
    if (!party.phone) {
      toast.error('This party does not have a phone number saved.');
      return;
    }
    const message = `Hello ${party.name},\n\nFollow this link to join my WhatsApp group: https://chat.whatsapp.com/Fm529Nk3pLzA3GdhzeYzAO?s=sh&p=a&ilr=0`;
    let phone = party.phone.replace(/\D/g, '');
    if (phone.length === 10) phone = '91' + phone;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleExportVCF = () => {
    const list = activeTab === 'customers' ? customers : suppliers;
    const vcfData = list
      .filter((p) => p.phone)
      .map(
        (p) => `BEGIN:VCARD\nVERSION:3.0\nFN:${p.name}\nTEL;TYPE=CELL:${p.phone}\nEND:VCARD`
      )
      .join('\n');

    if (!vcfData) {
      toast.error(`No ${activeTab} with phone numbers found.`);
      return;
    }
    const blob = new Blob([vcfData], { type: 'text/vcard' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTab}_contacts.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyNumbers = () => {
    const list = activeTab === 'customers' ? customers : suppliers;
    const numbers = list
      .filter((p) => p.phone)
      .map((p) => p.phone)
      .join(', ');
    if (numbers) {
      navigator.clipboard.writeText(numbers);
      toast.success(`Copied all phone numbers of ${activeTab} to clipboard!`);
    } else {
      toast.error(`No phone numbers found for ${activeTab}.`);
    }
  };

  return {
    activeTab,
    setActiveTab,
    filteredCustomers,
    filteredSuppliers,
    isAddModalOpen,
    setIsAddModalOpen: handleOpenChange,
    isSubmitting,
    editingId,
    formData,
    setFormData,
    searchQuery,
    setSearchQuery,
    balanceFilter,
    setBalanceFilter,
    currentPage,
    setCurrentPage,
    handleAddSubmit,
    handleEdit,
    handleDelete,
    handleCall,
    handleSendCommunityInvite,
    handleExportVCF,
    handleCopyNumbers,
    openPartyLedger: (type: 'customers' | 'suppliers', id: string) =>
      navigate(`/parties/${type}/${id}/ledger`),
  };
}

export type PartiesController = ReturnType<typeof usePartiesController>;
