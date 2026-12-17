import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { endOfMonth, format, startOfMonth, subMonths } from 'date-fns';
import toast from 'react-hot-toast';
import { extractApiError } from '../core/api/client';
import { downloadBlobAsFile } from '../utils/whatsapp';
import { formatCurrency, getEntityId } from '../core/utils/formatters';
import {
  BusinessProfileModel,
  CustomerModel,
  PaymentModel,
  SupplierModel,
} from '../models';
import type { BusinessProfile } from '../models/types';

export type LedgerPresetType = 'ALL' | 'TODAY' | 'THIS_MONTH' | 'LAST_MONTH' | 'FY' | 'CUSTOM';
export type LedgerFilterType = 'ALL' | 'INVOICE' | 'PAYMENT';

export function getLedgerEntryAmounts(entry: any, isCustomer: boolean): { dr: number; cr: number } {
  const isPayment = entry.type === 'PAYMENT';
  if (!isPayment) {
    return { dr: Number(entry.grandTotal || 0), cr: 0 };
  }
  const amt = Number(entry.amount || 0);
  const isDebitPayment = isCustomer
    ? entry.paymentType === 'MONEY_OUT'
    : entry.paymentType === 'MONEY_IN';
  return isDebitPayment ? { dr: amt, cr: 0 } : { dr: 0, cr: amt };
}

export function usePartyLedgerController() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const navigate = useNavigate();
  const isCustomer = type === 'customers';

  const [activePreset, setActivePreset] = useState<LedgerPresetType>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [typeFilter, setTypeFilter] = useState<LedgerFilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [data, setData] = useState<any>(null);
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Statement Print / Export Preview Dialog
  const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Record Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [bulkPayments, setBulkPayments] = useState([
    { amount: '', paymentMode: 'CASH', referenceId: '', notes: '' },
  ]);
  const [isSubmittingBulk, setIsSubmittingBulk] = useState(false);

  // Edit Payment Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editPaymentMode, setEditPaymentMode] = useState('CASH');

  const fetchLedger = useCallback(async () => {
    if (!id || !type) return;
    setIsLoading(true);
    try {
      const model = isCustomer ? CustomerModel : SupplierModel;
      const ledgerRes = await model.getLedger(id, {
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      });
      setData(ledgerRes);
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to load party ledger'));
    } finally {
      setIsLoading(false);
    }
  }, [id, type, isCustomer, startDate, endDate]);

  useEffect(() => {
    let active = true;
    BusinessProfileModel.get(true)
      .then((profileRes) => {
        if (active && profileRes) setBusinessProfile(profileRes);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger]);

  const party = data ? (isCustomer ? data.customer : data.supplier) : null;
  const openingBalance = Number(data?.openingBalance || 0);
  const closingBalance = Number(data?.closingBalance || 0);
  const totalDebit = Number(data?.totalDebit || 0);
  const totalCredit = Number(data?.totalCredit || 0);

  const handleSelectPreset = (preset: LedgerPresetType) => {
    setActivePreset(preset);
    const now = new Date();
    if (preset === 'ALL') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'TODAY') {
      const todayStr = format(now, 'yyyy-MM-dd');
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === 'THIS_MONTH') {
      setStartDate(format(startOfMonth(now), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
    } else if (preset === 'LAST_MONTH') {
      const lastMonth = subMonths(now, 1);
      setStartDate(format(startOfMonth(lastMonth), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(lastMonth), 'yyyy-MM-dd'));
    } else if (preset === 'FY') {
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const fyStartYear = currentMonth >= 3 ? currentYear : currentYear - 1;
      setStartDate(`${fyStartYear}-04-01`);
      setEndDate(`${fyStartYear + 1}-03-31`);
    }
  };

  const filteredLedger = useMemo(() => {
    const rawLedger = data?.ledger || [];
    return rawLedger.filter((entry: any) => {
      if (typeFilter === 'INVOICE' && entry.type === 'PAYMENT') return false;
      if (typeFilter === 'PAYMENT' && entry.type !== 'PAYMENT') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const voucher = (entry.invoiceNumber || entry.referenceId || '').toLowerCase();
        const mode = (entry.paymentMode || '').toLowerCase();
        const notes = (entry.notes || '').toLowerCase();
        const items =
          entry.items
            ?.map((it: any) => `${it.productId?.name || ''} ${it.serialNumbers?.join(' ') || ''}`)
            .join(' ')
            .toLowerCase() || '';
        return voucher.includes(q) || mode.includes(q) || notes.includes(q) || items.includes(q);
      }
      return true;
    });
  }, [data, typeFilter, searchQuery]);

  const periodLabel = useMemo(() => {
    if (startDate && endDate) {
      return `${format(new Date(startDate), 'dd MMM yyyy')} to ${format(
        new Date(endDate),
        'dd MMM yyyy'
      )}`;
    }
    if (startDate) return `From ${format(new Date(startDate), 'dd MMM yyyy')}`;
    if (endDate) return `Up to ${format(new Date(endDate), 'dd MMM yyyy')}`;
    return 'All Historical Transactions';
  }, [startDate, endDate]);

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!party) return;

    const validPayments = bulkPayments.filter((p) => Number(p.amount) > 0);
    if (validPayments.length === 0) {
      toast.error('Please enter at least one valid payment amount.');
      return;
    }

    setIsSubmittingBulk(true);
    try {
      const payload = validPayments.map((p) => ({
        entityType: isCustomer ? 'CUSTOMER' : 'SUPPLIER',
        entityId: getEntityId(party),
        type: isCustomer ? 'MONEY_IN' : 'MONEY_OUT',
        amount: Number(p.amount),
        paymentMode: p.paymentMode,
        referenceId: p.referenceId || undefined,
        notes: p.notes || undefined,
      }));
      await PaymentModel.bulkRecord(payload);
      toast.success('Payments recorded successfully');
      setIsPaymentModalOpen(false);
      setBulkPayments([{ amount: '', paymentMode: 'CASH', referenceId: '', notes: '' }]);
      await fetchLedger();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to record payments'));
    } finally {
      setIsSubmittingBulk(false);
    }
  };

  const handleOpenEditPayment = (entry: any) => {
    setEditingPaymentId(getEntityId(entry));
    setEditAmount(entry.amount ? String(entry.amount) : '');
    setEditPaymentMode(entry.paymentMode || 'CASH');
    setIsEditModalOpen(true);
  };

  const handleUpdatePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPaymentId) return;
    setIsSubmittingEdit(true);
    try {
      await PaymentModel.update(editingPaymentId, {
        amount: Number(editAmount),
        paymentMode: editPaymentMode,
      });
      toast.success('Payment updated successfully');
      setIsEditModalOpen(false);
      setEditingPaymentId(null);
      setEditAmount('');
      await fetchLedger();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to update payment'));
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (
      !window.confirm(
        'Are you sure you want to delete this payment record? The running balance will be automatically recalculated.'
      )
    ) {
      return;
    }
    try {
      await PaymentModel.remove(paymentId);
      toast.success('Payment deleted successfully');
      await fetchLedger();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to delete payment'));
    }
  };

  const handleCall = () => {
    if (!party?.phone) {
      toast.error('No phone number found for this party.');
      return;
    }
    window.location.href = `tel:${party.phone.replace(/[^0-9+]/g, '')}`;
  };

  const handleSendWhatsAppStatement = () => {
    if (!party?.phone) {
      toast.error('No phone number found for this party.');
      return;
    }
    let cleanPhone = party.phone.replace(/\D/g, '');
    if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
    const compName = businessProfile?.businessName || 'Anshika Enterprises';

    const statusNote = isCustomer
      ? closingBalance > 0
        ? 'Due to Pay (लेना बाकी है)'
        : closingBalance < 0
        ? 'Advance Credit (एडवांस जमा)'
        : 'All Settled (हिसाब चुकता)'
      : closingBalance > 0
      ? 'Due to Pay (देना बाकी है)'
      : closingBalance < 0
      ? 'Advance Paid (एडवांस दिया)'
      : 'All Settled (हिसाब चुकता)';

    let msg = `*ACCOUNT STATEMENT / खाता विवरण*\n*${compName.toUpperCase()}*\n─────────────────────────\n`;
    msg += `*Party Name:* ${party.name}\n*Period:* ${periodLabel}\n\n`;
    msg += `• *Opening Balance:* ${formatCurrency(Math.abs(openingBalance))}\n`;
    msg += `• *Total Invoiced (+):* ${formatCurrency(totalDebit)}\n`;
    msg += `• *Total Paid (-):* ${formatCurrency(totalCredit)}\n`;
    msg += `─────────────────────────\n*Net Balance:* *${formatCurrency(Math.abs(closingBalance))}* (${statusNote})\n─────────────────────────\n`;

    if (isCustomer && closingBalance > 0) {
      msg += `\n*Bank & UPI Payment Details:*\n`;
      if (businessProfile?.upiId) msg += `UPI ID: *${businessProfile.upiId}*\n`;
      if (businessProfile?.bankName && businessProfile?.accountNumber) {
        msg += `Bank: ${businessProfile.bankName}\nA/C: ${businessProfile.accountNumber} | IFSC: ${
          businessProfile.ifscCode || ''
        }\n`;
      }
      msg += `\nPlease clear the balance at your earliest convenience. Thank you!`;
    } else {
      msg += `\nThank you for your business and partnership!`;
    }

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleExportCSV = () => {
    if (!party) return;
    const compName = businessProfile?.businessName || 'ANSHIKA ENTERPRISES';
    const compGstin = businessProfile?.gstin || '09BZOPK7723E1Z1';
    const compPhone = businessProfile?.phone || '8840527476';

    const csvMeta = [
      `"${compName} - ACCOUNT STATEMENT"`,
      `"GSTIN: ${compGstin} | Phone: ${compPhone}"`,
      `"Party: ${party.name} | Phone: ${party.phone || '-'} | GSTIN: ${party.gstNumber || '-'}"`,
      `"Period: ${periodLabel}"`,
      `"Opening Balance: ₹${openingBalance.toFixed(2)}"`,
      `"Total Debit (Dr): ₹${totalDebit.toFixed(2)}"`,
      `"Total Credit (Cr): ₹${totalCredit.toFixed(2)}"`,
      `"Closing Balance: ₹${closingBalance.toFixed(2)} (${
        closingBalance >= 0 ? 'Dr / You Get' : 'Cr / You Give'
      })"`,
      `""`,
    ];

    const headers = [
      'Date',
      'Time',
      'Type',
      'Voucher / Ref',
      'Particulars / Items',
      'Payment Mode',
      'Debit (Dr)',
      'Credit (Cr)',
      'Running Balance',
    ];
    const rows: string[][] = [];

    if (openingBalance !== 0 || startDate) {
      rows.push([
        startDate || '-',
        '-',
        'OPENING_BALANCE',
        'OP-BAL',
        'Opening Balance b/f (पिछला बकाया)',
        '-',
        openingBalance > 0 ? openingBalance.toFixed(2) : '0.00',
        openingBalance < 0 ? Math.abs(openingBalance).toFixed(2) : '0.00',
        openingBalance.toFixed(2),
      ]);
    }

    filteredLedger.forEach((entry: any) => {
      const isPayment = entry.type === 'PAYMENT';
      const { dr: drNum, cr: crNum } = getLedgerEntryAmounts(entry, isCustomer);
      const dr = drNum.toFixed(2);
      const cr = crNum.toFixed(2);
      const dateFormatted = format(new Date(entry.date), 'dd/MM/yyyy');
      const timeFormatted = format(new Date(entry.date), 'hh:mm a');
      const typeLabel = isPayment
        ? entry.paymentType === 'MONEY_IN'
          ? 'Payment In'
          : 'Payment Out'
        : isCustomer
        ? 'Sales Invoice'
        : 'Purchase Bill';
      const voucher = entry.invoiceNumber || entry.referenceId || '-';
      const particular = isPayment
        ? `Payment via ${
            entry.paymentMode === 'SCRAP'
              ? 'Battery Scrap (पुराना बैटरी)'
              : entry.paymentMode || 'Cash'
          }${entry.notes ? ` - ${entry.notes}` : ''}`
        : entry.items
            ?.map((it: any) => `${it.productId?.name || 'Product'} (x${it.quantity || 1})`)
            .join('; ') || 'Invoice';
      const mode = isPayment ? entry.paymentMode || 'CASH' : '-';
      const bal = Number(entry.runningBalance ?? 0).toFixed(2);
      rows.push([dateFormatted, timeFormatted, typeLabel, voucher, particular, mode, dr, cr, bal]);
    });

    const escapeCell = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
    const csvContent =
      '\uFEFF' +
      [
        ...csvMeta,
        headers.map(escapeCell).join(','),
        ...rows.map((r) => r.map(escapeCell).join(',')),
      ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${party.name.replace(/[^a-zA-Z0-9_-]/g, '_')}_Statement_${
      startDate || 'all'
    }_to_${endDate || 'today'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Excel / CSV statement exported successfully');
  };

  const handleDownloadPDF = async () => {
    if (!party) {
      toast.error('Party details not loaded');
      return;
    }
    setIsDownloadingPdf(true);
    try {
      const model = isCustomer ? CustomerModel : SupplierModel;
      const pdfBlob = await model.downloadLedgerPdf(getEntityId(party), {
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
        ...(typeFilter !== 'ALL' ? { typeFilter } : {}),
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      });
      const safeName = (party.name || 'Party').replace(/[^a-zA-Z0-9_-]+/g, '_');
      downloadBlobAsFile(pdfBlob, `${safeName}_Account_Statement.pdf`);
      toast.success('PDF statement downloaded successfully');
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to generate PDF statement'));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return {
    isCustomer,
    isLoading,
    party,
    businessProfile,
    openingBalance,
    closingBalance,
    totalDebit,
    totalCredit,
    filteredLedger,
    periodLabel,
    activePreset,
    handleSelectPreset,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    setActivePreset,
    typeFilter,
    setTypeFilter,
    searchQuery,
    setSearchQuery,
    isStatementModalOpen,
    setIsStatementModalOpen,
    isDownloadingPdf,
    handleDownloadPDF,
    handlePrintStatement: () => window.print(),
    isPaymentModalOpen,
    setIsPaymentModalOpen,
    bulkPayments,
    setBulkPayments,
    isSubmittingBulk,
    handleRecordPayment,
    isEditModalOpen,
    setIsEditModalOpen,
    editAmount,
    setEditAmount,
    editPaymentMode,
    setEditPaymentMode,
    isSubmittingEdit,
    handleOpenEditPayment,
    handleUpdatePayment,
    handleDeletePayment,
    handleCall,
    handleSendWhatsAppStatement,
    handleExportCSV,
    goBackToParties: () => navigate('/parties'),
  };
}

export type PartyLedgerController = ReturnType<typeof usePartyLedgerController>;
