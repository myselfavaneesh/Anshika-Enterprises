import { useCallback, useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ProductModel, PurchaseModel, SupplierModel } from '../models';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { SHOP_STATE_CODE } from '../core/utils/gstCalculator';
import type { Product, Supplier } from '../models/types';

export interface PurchaseCartItem {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  serialNumbers: string[];
}

export function usePurchaseFormController({
  mode,
  purchaseId,
}: {
  mode: 'create' | 'edit';
  purchaseId?: string;
}) {
  const navigate = useNavigate();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [supplierSearch, setSupplierSearch] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');

  const [cart, setCart] = useState<PurchaseCartItem[]>([]);

  const [serialInput, setSerialInput] = useState('');
  const [selectedSerials, setSelectedSerials] = useState<string[]>([]);
  const [isSerialsDialogOpen, setIsSerialsDialogOpen] = useState(false);

  const [isQuantityDialogOpen, setIsQuantityDialogOpen] = useState(false);
  const [selectedQuantity, setSelectedQuantity] = useState('1');

  const [purchaseInvoiceNumber, setPurchaseInvoiceNumber] = useState('');
  const [discount, setDiscount] = useState('0');
  const [taxRate, setTaxRate] = useState('18');
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMode, setPaymentMode] = useState('CASH');

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [supRes, prodRes] = await Promise.all([
          SupplierModel.list(true),
          ProductModel.listLite(),
        ]);
        if (!active) return;
        setSuppliers(supRes);
        setProducts(prodRes);

        if (mode === 'edit' && purchaseId) {
          const purchase = await PurchaseModel.getById(purchaseId);
          if (!active) return;
          setPurchaseInvoiceNumber(purchase.purchaseInvoiceNumber || '');
          const sid = getEntityId(purchase.supplierId);
          setSelectedSupplierId(sid);
          if (purchase.supplierId) {
            setSupplierSearch(
              `${purchase.supplierId.name} (${purchase.supplierId.phone || ''})`
            );
          }
          setDiscount(String(purchase.discount || 0));
          setTaxRate(String(purchase.taxRate || 0));
          setAmountPaid(String(purchase.amountPaid || 0));
          setPaymentMode(purchase.paymentMode || 'CASH');

          setCart(
            (purchase.items || []).map((item: any) => ({
              productId: getEntityId(item.productId),
              name: item.productId?.name || 'Product',
              sku: item.productId?.sku || '',
              quantity: Number(item.quantity || 1),
              unitPrice: Number(item.unitPrice || 0),
              totalPrice: Number(item.totalPrice || 0),
              serialNumbers: item.serialNumbers || [],
            }))
          );
        }
      } catch (err) {
        if (active) toast.error(extractApiError(err, 'Failed to load purchase form data'));
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [mode, purchaseId]);

  useEffect(() => {
    const matched = suppliers.find(
      (sup) => `${sup.name} (${sup.phone || ''})` === supplierSearch || sup.name === supplierSearch
    );
    setSelectedSupplierId(matched ? getEntityId(matched) : '');
  }, [supplierSearch, suppliers]);

  useEffect(() => {
    if (!productSearch) {
      setSelectedProductId('');
      return;
    }
    const searchLower = productSearch.toLowerCase();
    const p = products.find((prod) => {
      const name = prod.name?.toLowerCase() || '';
      const sku = prod.sku?.toLowerCase() || '';
      const combined = prod.sku ? `${name} (${sku})` : name;
      return name === searchLower || sku === searchLower || combined === searchLower;
    });

    const pid = p ? getEntityId(p) : '';
    if (p && pid !== selectedProductId) {
      setSelectedProductId(pid);
      if (p.trackSerials === false) {
        setIsQuantityDialogOpen(true);
        setSelectedQuantity('1');
      } else {
        setIsSerialsDialogOpen(true);
      }
    } else if (!p) {
      setSelectedProductId('');
    }
  }, [productSearch, products, selectedProductId]);

  const handleSerialScan = (code: string) => {
    if (code && !selectedSerials.includes(code)) {
      setSelectedSerials((prev) => [...prev, code]);
    }
  };

  const handleManualSerialAdd = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && serialInput.trim()) {
      e.preventDefault();
      const newSerials = serialInput
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const uniqueNew = newSerials.filter((s) => !selectedSerials.includes(s));
      if (uniqueNew.length > 0) {
        setSelectedSerials((prev) => [...prev, ...uniqueNew]);
      }
      setSerialInput('');
    }
  };

  const removeSerial = (serial: string) => {
    setSelectedSerials((prev) => prev.filter((s) => s !== serial));
  };

  const addToCart = () => {
    if (!selectedProductId) return;
    const product = products.find((p) => getEntityId(p) === selectedProductId);
    if (!product) return;

    if (product.trackSerials !== false && selectedSerials.length === 0) return;

    const qty = product.trackSerials === false ? Number(selectedQuantity) : selectedSerials.length;
    if (qty <= 0) return;

    const pid = getEntityId(product);
    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.productId === pid);
      if (existingIndex >= 0) {
        const next = [...prev];
        const target = next[existingIndex];
        const mergedSerials = Array.from(new Set([...target.serialNumbers, ...selectedSerials]));
        const newQty = target.quantity + qty;
        next[existingIndex] = {
          ...target,
          quantity: newQty,
          serialNumbers: mergedSerials,
          totalPrice: newQty * target.unitPrice,
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: pid,
          name: product.name,
          sku: product.sku,
          quantity: qty,
          unitPrice: 0,
          totalPrice: 0,
          serialNumbers: selectedSerials,
        },
      ];
    });

    setProductSearch('');
    setSelectedProductId('');
    setSelectedSerials([]);
    setSerialInput('');
    setIsSerialsDialogOpen(false);
    setIsQuantityDialogOpen(false);
    setSelectedQuantity('1');
    setTimeout(() => document.getElementById('purchase-product-input')?.focus(), 100);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const updateItemPrice = (productId: string, price: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, unitPrice: price, totalPrice: item.quantity * price }
          : item
      )
    );
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
    const discountVal = parseFloat(discount) || 0;
    const taxableAmount = Math.max(0, subtotal - discountVal);
    const taxRateVal = parseFloat(taxRate) || 0;

    const supplier = suppliers.find((s) => getEntityId(s) === selectedSupplierId);
    const supplierState = (supplier as any)?.gstStateCode || supplier?.stateCode || SHOP_STATE_CODE;

    const taxAmount = (taxableAmount * taxRateVal) / 100;
    const isInterState = supplierState !== SHOP_STATE_CODE;
    const cgstAmount = isInterState ? 0 : taxAmount / 2;
    const sgstAmount = isInterState ? 0 : taxAmount / 2;
    const igstAmount = isInterState ? taxAmount : 0;
    const grandTotal = taxableAmount + taxAmount;

    return {
      subtotal,
      discountVal,
      taxableAmount,
      taxRateVal,
      taxAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      grandTotal,
      isInterState,
    };
  }, [cart, discount, taxRate, suppliers, selectedSupplierId]);

  const handleSubmit = useCallback(async () => {
    if (!selectedSupplierId) {
      toast.error('Please select a supplier');
      return;
    }
    if (!purchaseInvoiceNumber.trim()) {
      toast.error('Please enter the purchase invoice number');
      return;
    }
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    if (cart.some((item) => item.unitPrice <= 0)) {
      toast.error('Please enter a valid unit price for all items');
      return;
    }

    setIsSubmitting(true);
    try {
      const items = cart.map((item) => {
        const itemProportion = totals.subtotal > 0 ? item.totalPrice / totals.subtotal : 0;
        const itemDiscount = totals.discountVal * itemProportion;
        const itemTaxableTotalPrice = item.totalPrice - itemDiscount;
        const itemTaxableUnitPrice =
          item.quantity > 0 ? itemTaxableTotalPrice / item.quantity : 0;

        return {
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxableUnitPrice: itemTaxableUnitPrice,
          taxableTotalPrice: itemTaxableTotalPrice,
          serialNumbers: item.serialNumbers,
        };
      });

      const payload = {
        purchaseInvoiceNumber: purchaseInvoiceNumber.trim(),
        supplierId: selectedSupplierId,
        items,
        subtotal: totals.subtotal,
        discount: totals.discountVal,
        taxableAmount: totals.taxableAmount,
        taxRate: totals.taxRateVal,
        taxAmount: totals.taxAmount,
        cgstAmount: totals.cgstAmount,
        sgstAmount: totals.sgstAmount,
        igstAmount: totals.igstAmount,
        grandTotal: totals.grandTotal,
        amountPaid: parseFloat(amountPaid) || 0,
        paymentMode,
      };

      if (mode === 'edit' && purchaseId) {
        await PurchaseModel.update(purchaseId, payload);
        toast.success('Purchase updated successfully');
        navigate('/purchases');
      } else {
        await PurchaseModel.create(payload);
        if (confirm('Purchase recorded successfully. Go to Purchases list?')) {
          navigate('/purchases');
        } else {
          setCart([]);
          setSelectedSupplierId('');
          setSupplierSearch('');
          setDiscount('0');
          setAmountPaid('');
          setPurchaseInvoiceNumber('');
        }
      }
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to save purchase'));
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedSupplierId, purchaseInvoiceNumber, cart, totals, amountPaid, paymentMode, mode, purchaseId, navigate]);

  return {
    mode,
    suppliers,
    products,
    selectedSupplierId,
    supplierSearch,
    setSupplierSearch,
    productSearch,
    setProductSearch,
    selectedProductId,
    cart,
    serialInput,
    setSerialInput,
    selectedSerials,
    isSerialsDialogOpen,
    setIsSerialsDialogOpen,
    isQuantityDialogOpen,
    setIsQuantityDialogOpen,
    selectedQuantity,
    setSelectedQuantity,
    purchaseInvoiceNumber,
    setPurchaseInvoiceNumber,
    discount,
    setDiscount,
    taxRate,
    setTaxRate,
    amountPaid,
    setAmountPaid,
    paymentMode,
    setPaymentMode,
    isSubmitting,
    totals,
    handleSerialScan,
    handleManualSerialAdd,
    removeSerial,
    addToCart,
    removeFromCart,
    updateItemPrice,
    handleSubmit,
    goBack: () => navigate('/purchases'),
  };
}

export type PurchaseFormController = ReturnType<typeof usePurchaseFormController>;
