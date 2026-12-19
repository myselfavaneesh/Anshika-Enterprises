import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../core/api/client';
import { BusinessProfileModel } from '../models';

export const BUSINESS_STATES: { code: string; name: string }[] = [
  { code: '01', name: 'Jammu and Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman and Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
  { code: '97', name: 'Other Territory' },
];

export interface BranchItem {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  gstin?: string;
}

export function useBusinessProfileController() {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('basic');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Brand
  const [businessName, setBusinessName] = useState('Anshika Enterprises');
  const [legalName, setLegalName] = useState('');
  const [businessType, setBusinessType] = useState('BOTH');
  const [businessCategory, setBusinessCategory] = useState('Power & Solar Appliances');
  const [ownerName, setOwnerName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Contact & Address
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('Uttar Pradesh');
  const [stateCode, setStateCode] = useState('09');
  const [pincode, setPincode] = useState('');
  const [country, setCountry] = useState('India');

  // Tax
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [gstType, setGstType] = useState('REGULAR');
  const [defaultGstRate, setDefaultGstRate] = useState<number>(18);
  const [defaultHsn, setDefaultHsn] = useState('');

  // Bank
  const [accountHolderName, setAccountHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [maskedAccountNumber, setMaskedAccountNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [confirmAccountNumber, setConfirmAccountNumber] = useState('');
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [ifscCode, setIfscCode] = useState('');
  const [bankBranch, setBankBranch] = useState('');
  const [upiId, setUpiId] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);

  // Invoice
  const [invoicePrefix, setInvoicePrefix] = useState('INV');
  const [startingNumber, setStartingNumber] = useState<number>(1);
  const [termsAndConditions, setTermsAndConditions] = useState('');
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [defaultPrintSize, setDefaultPrintSize] = useState('A4');
  const [showBankDetails, setShowBankDetails] = useState(true);
  const [showSignature, setShowSignature] = useState(true);

  // Branches
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [newBranch, setNewBranch] = useState<BranchItem>({
    id: '',
    name: '',
    address: '',
    phone: '',
    gstin: '',
  });
  const [showAddBranch, setShowAddBranch] = useState(false);

  // Status
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [needsReverification, setNeedsReverification] = useState(false);

  const canModify = isAdmin || user?.role === 'manager';

  const fetchProfile = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await BusinessProfileModel.get(false);

      setBusinessName(data.businessName || '');
      setLegalName(data.legalName || '');
      setBusinessType(data.businessType || 'BOTH');
      setBusinessCategory(data.businessCategory || '');
      setOwnerName(data.ownerName || '');
      setLogoUrl(data.logoUrl || null);

      setPhone(data.phone || '');
      setAlternatePhone(data.alternatePhone || '');
      setEmail(data.email || '');
      setWebsite(data.website || '');

      setAddressLine1(data.addressLine1 || '');
      setAddressLine2(data.addressLine2 || '');
      setCity(data.city || '');
      setDistrict(data.district || '');
      setState(data.state || 'Uttar Pradesh');
      setStateCode(data.stateCode || '09');
      setPincode(data.pincode || '');
      setCountry(data.country || 'India');

      setGstin(data.gstin || '');
      setPan(data.pan || '');
      setGstType(data.gstType || 'REGULAR');
      setDefaultGstRate(Number(data.defaultGstRate || 18));
      setDefaultHsn(data.defaultHsn || '');

      setAccountHolderName(data.accountHolderName || '');
      setBankName(data.bankName || '');
      setMaskedAccountNumber(data.maskedAccountNumber || data.accountNumber || '');
      setAccountNumber(data.maskedAccountNumber || data.accountNumber || '');
      setConfirmAccountNumber('');
      setIsEditingAccount(!data.maskedAccountNumber && !data.accountNumber);
      setIfscCode(data.ifscCode || '');
      setBankBranch(data.bankBranch || '');
      setUpiId(data.upiId || '');
      setQrCodeUrl(data.qrCodeUrl || null);

      setInvoicePrefix(data.invoicePrefix || 'INV');
      setStartingNumber(Number(data.startingNumber || 1));
      setTermsAndConditions(data.termsAndConditions || '');
      setSignatureUrl(data.signatureUrl || null);
      setDefaultPrintSize(data.defaultPrintSize || 'A4');
      setShowBankDetails(data.showBankDetails !== false);
      setShowSignature(data.showSignature !== false);

      setBranches(Array.isArray(data.branches) ? data.branches : []);
      setCompletionPercentage(data.completionPercentage || 0);
      setNeedsReverification(Boolean(data.needsReverification));
      setIsDirty(false);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load business profile settings.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleStateChange = (selectedStateName: string) => {
    setState(selectedStateName);
    const found = BUSINESS_STATES.find(
      (s) => s.name.toLowerCase() === selectedStateName.toLowerCase()
    );
    if (found) setStateCode(found.code);
    setIsDirty(true);
  };

  const handleFileUpload = (file: File, assetType: 'logo' | 'signature' | 'qrCode') => {
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File size must be less than 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const res = await BusinessProfileModel.uploadAsset(base64, assetType);
        if (assetType === 'logo') setLogoUrl(res.url);
        if (assetType === 'signature') setSignatureUrl(res.url);
        if (assetType === 'qrCode') setQrCodeUrl(res.url);
        setIsDirty(true);
        toast.success(`${assetType.charAt(0).toUpperCase() + assetType.slice(1)} uploaded successfully!`);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to upload image.'));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!canModify) {
      toast.error('Access denied. Only Admins can modify business profile.');
      return;
    }

    const trimmedAccount = accountNumber.trim();
    if (isEditingAccount && trimmedAccount && !trimmedAccount.includes('•')) {
      if (trimmedAccount !== confirmAccountNumber.trim()) {
        toast.error('Bank Account Number and Confirm Account Number do not match!');
        return;
      }
    }

    if (gstin && gstin.trim().length >= 2) {
      const gstPrefix = gstin.trim().slice(0, 2);
      if (stateCode && gstPrefix !== stateCode) {
        toast.error(`GSTIN prefix (${gstPrefix}) does not match selected State Code (${stateCode})!`);
        return;
      }
    }

    setIsSaving(true);
    try {
      const payload: Record<string, unknown> = {
        businessName: businessName.trim(),
        legalName,
        businessType,
        businessCategory,
        ownerName,
        logoUrl,
        phone: phone.trim(),
        alternatePhone: alternatePhone.trim(),
        email: email.trim(),
        website: website.trim(),
        addressLine1,
        addressLine2,
        city,
        district,
        state,
        stateCode,
        pincode: pincode.trim(),
        country,
        gstin: gstin.trim().toUpperCase(),
        pan: pan.trim().toUpperCase(),
        gstType,
        defaultGstRate: Number.isFinite(Number(defaultGstRate)) ? Number(defaultGstRate) : 18,
        defaultHsn: defaultHsn.trim(),
        accountHolderName,
        bankName,
        ifscCode: ifscCode.trim().toUpperCase(),
        bankBranch,
        upiId: upiId.trim(),
        qrCodeUrl,
        invoicePrefix: invoicePrefix.trim().toUpperCase() || 'INV',
        startingNumber: Math.max(1, Math.floor(Number(startingNumber)) || 1),
        termsAndConditions,
        signatureUrl,
        defaultPrintSize,
        showBankDetails,
        showSignature,
        branches,
      };

      if (isEditingAccount && trimmedAccount && !trimmedAccount.includes('•')) {
        payload.accountNumber = trimmedAccount;
      } else if (isEditingAccount && trimmedAccount === '' && maskedAccountNumber) {
        payload.accountNumber = '';
      }

      const res = await BusinessProfileModel.update(payload);
      toast.success('Business Profile updated successfully!');
      const nextMasked = res.profile.maskedAccountNumber || '';
      setCompletionPercentage(res.profile.completionPercentage || 0);
      setMaskedAccountNumber(nextMasked);
      setAccountNumber(nextMasked);
      setConfirmAccountNumber('');
      setNeedsReverification(Boolean(res.profile.needsReverification));
      setIsDirty(false);
      setIsEditingAccount(!nextMasked);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save business profile.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddBranch = () => {
    if (!newBranch.name.trim()) {
      toast.error('Branch name is required');
      return;
    }
    setBranches((prev) => [...prev, { ...newBranch, id: `br-${Date.now()}` }]);
    setNewBranch({ id: '', name: '', address: '', phone: '', gstin: '' });
    setShowAddBranch(false);
    setIsDirty(true);
    toast.success('Branch added.');
  };

  const handleRemoveBranch = (id: string) => {
    setBranches((prev) => prev.filter((b) => b.id !== id));
    setIsDirty(true);
    toast.success('Branch removed.');
  };

  return {
    canModify,
    activeTab,
    setActiveTab,
    isLoading,
    isSaving,
    isDirty,
    setIsDirty,
    businessName,
    setBusinessName,
    legalName,
    setLegalName,
    businessType,
    setBusinessType,
    businessCategory,
    setBusinessCategory,
    ownerName,
    setOwnerName,
    logoUrl,
    setLogoUrl,
    phone,
    setPhone,
    alternatePhone,
    setAlternatePhone,
    email,
    setEmail,
    website,
    setWebsite,
    addressLine1,
    setAddressLine1,
    addressLine2,
    setAddressLine2,
    city,
    setCity,
    district,
    setDistrict,
    state,
    stateCode,
    pincode,
    setPincode,
    country,
    gstin,
    setGstin,
    pan,
    setPan,
    gstType,
    setGstType,
    defaultGstRate,
    setDefaultGstRate,
    defaultHsn,
    setDefaultHsn,
    accountHolderName,
    setAccountHolderName,
    bankName,
    setBankName,
    maskedAccountNumber,
    accountNumber,
    setAccountNumber,
    confirmAccountNumber,
    setConfirmAccountNumber,
    isEditingAccount,
    setIsEditingAccount,
    ifscCode,
    setIfscCode,
    bankBranch,
    setBankBranch,
    upiId,
    setUpiId,
    qrCodeUrl,
    setQrCodeUrl,
    invoicePrefix,
    setInvoicePrefix,
    startingNumber,
    setStartingNumber,
    termsAndConditions,
    setTermsAndConditions,
    signatureUrl,
    setSignatureUrl,
    defaultPrintSize,
    setDefaultPrintSize,
    showBankDetails,
    setShowBankDetails,
    showSignature,
    setShowSignature,
    branches,
    newBranch,
    setNewBranch,
    showAddBranch,
    setShowAddBranch,
    completionPercentage,
    needsReverification,
    fetchProfile,
    handleStateChange,
    handleFileUpload,
    handleSave,
    handleAddBranch,
    handleRemoveBranch,
  };
}

export type BusinessProfileController = ReturnType<typeof useBusinessProfileController>;
