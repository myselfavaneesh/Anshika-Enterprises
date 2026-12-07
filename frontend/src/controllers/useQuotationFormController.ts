import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CustomerModel, ProductModel, QuotationModel } from '../models';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { SHOP_STATE_CODE } from '../core/utils/gstCalculator';
import type { Customer, Product } from '../models/types';

export interface QuotationCartItem {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  gstRate: number;
  isGstInclusive: boolean;
  wattage: number;
}

export interface QuotationServiceDraft {
  name: string;
  amount: string;
  gstRate: string;
  isGstInclusive: boolean;
}

export function useQuotationFormController({
  mode,
  quotationId,
}: {
  mode: 'create' | 'edit';
  quotationId?: string;
}) {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const [cart, setCart] = useState<QuotationCartItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  const [quantityInput, setQuantityInput] = useState('1');
  const [discount, setDiscount] = useState('0');
  const [invoiceType, setInvoiceType] = useState<'GST' | 'NON_GST'>('GST');
  const [validUntil, setValidUntil] = useState('');
  const [selectedServices, setSelectedServices] = useState<QuotationServiceDraft[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick Add Customer Modal
  const [isAddCustomerModalOpen, setIsAddCustomerModalOpen] = useState(false);
  const [newCustomerData, setNewCustomerData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    gstNumber: '',
    state: '',
    stateCode: '',
  });
  const [isSubmittingCustomer, setIsSubmittingCustomer] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [custRes, prodRes] = await Promise.all([
          CustomerModel.list(true),
          ProductModel.listLite(),
        ]);
        if (!active) return;
        setCustomers(custRes);
        setProducts(prodRes);

        if (mode === 'edit' && quotationId) {
          const q = await QuotationModel.getById(quotationId);
          if (!active) return;
          const cid = getEntityId(q.customerId);
          setSelectedCustomerId(cid);
          if (q.customerId) {
            setCustomerSearch(`${q.customerId.name} (${q.customerId.phone || ''})`);
          }
          setDiscount(String(q.discount || 0));
          if (q.invoiceType) {
            setInvoiceType(q.invoiceType === 'NON_GST' ? 'NON_GST' : 'GST');
          }
          if (q.validUntil) {
            setValidUntil(new Date(q.validUntil).toISOString().split('T')[0]);
          }
          if (Array.isArray(q.services)) {
            setSelectedServices(
              q.services.map((s) => ({
                name: s.name,
                amount: String(s.amount || 0),
                gstRate: String(s.gstRate || 0),
                isGstInclusive: s.isGstInclusive !== undefined ? s.isGstInclusive : true,
              }))
            );
          }
          setCart(
            (q.items || []).map((item: any) => ({
              productId: getEntityId(item.productId),
              name: item.productId?.name || 'Product',
              sku: item.productId?.sku || '',
              quantity: Number(item.quantity || 1),
              unitPrice: Number(item.unitPrice || 0),
              totalPrice: Number(item.totalPrice || 0),
              gstRate: Number(item.gstRate ?? item.productId?.gstRate ?? 0),
              isGstInclusive:
                item.productId?.isGstInclusive !== undefined ? item.productId.isGstInclusive : true,
              wattage: Number(item.wattage ?? item.productId?.wattage ?? 0),
            }))
          );
        }
      } catch (err) {
        if (active) toast.error(extractApiError(err, 'Failed to load quotation workspace'));
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [mode, quotationId]);

  useEffect(() => {
    if (!productSearch) {
      setSelectedProductId('');
      return;
    }
    const searchLower = productSearch.toLowerCase();
    const found = products.find((p) => {
      const name = p.name?.toLowerCase() || '';
      const sku = p.sku?.toLowerCase() || '';
      const combined = p.sku ? `${name} (${sku})` : name;
      return name === searchLower || sku === searchLower || combined === searchLower;
    });
    if (found) {
      setSelectedProductId(getEntityId(found));
    }
  }, [productSearch, products]);

  const handleAddCustomerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmittingCustomer(true);
    try {
      const created = await CustomerModel.create(newCustomerData);
      setCustomers((prev) => [...prev, created]);
      setSelectedCustomerId(getEntityId(created));
      setCustomerSearch(`${created.name} (${created.phone || ''})`);
      setIsAddCustomerModalOpen(false);
      setNewCustomerData({
        name: '',
        phone: '',
        email: '',
        address: '',
        gstNumber: '',
        state: '',
        stateCode: '',
      });
      toast.success('Customer added successfully!');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to add customer'));
    } finally {
      setIsSubmittingCustomer(false);
    }
  };

  const addToCart = () => {
    if (!selectedProductId || Number(quantityInput) <= 0) {
      toast.error('Please select a product and valid quantity');
      return;
    }
    const product = products.find((p) => getEntityId(p) === selectedProductId);
    if (!product) return;

    const pid = getEntityId(product);
    const qty = Number(quantityInput);

    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.productId === pid);
      if (existingIdx >= 0) {
        const next = [...prev];
        const target = next[existingIdx];
        const newQty = target.quantity + qty;
        const calcQty = target.wattage > 0 ? newQty * target.wattage : newQty;
        next[existingIdx] = {
          ...target,
          quantity: newQty,
          totalPrice: calcQty * target.unitPrice,
        };
        return next;
      }
      const wattage = Number(product.wattage || 0);
      const calcQty = wattage > 0 ? qty * wattage : qty;
      return [
        ...prev,
        {
          productId: pid,
          name: product.name,
          sku: product.sku,
          quantity: qty,
          unitPrice: Number(product.sellingPrice || 0),
          totalPrice: calcQty * Number(product.sellingPrice || 0),
          gstRate: Number(product.gstRate || 0),
          isGstInclusive: product.isGstInclusive !== undefined ? product.isGstInclusive : true,
          wattage,
        },
      ];
    });

    setSelectedProductId('');
    setProductSearch('');
    setQuantityInput('1');
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const updateItemPrice = (productId: string, price: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const calcQty = item.wattage > 0 ? item.quantity * item.wattage : item.quantity;
        return { ...item, unitPrice: price, totalPrice: calcQty * price };
      })
    );
  };

  const totals = useMemo(() => {
    const selectedCustomer = customers.find((c) => getEntityId(c) === selectedCustomerId);
    const isInterState = Boolean(
      selectedCustomer?.stateCode && selectedCustomer.stateCode !== SHOP_STATE_CODE
    );

    const processedCart = cart.map((item) => {
      const trueGstRate = invoiceType === 'NON_GST' ? 0 : item.gstRate || 0;
      const calcQty = item.wattage > 0 ? item.quantity * item.wattage : item.quantity;
      const lineTotal = item.totalPrice;

      let lineTaxable = lineTotal;
      let lineTax = 0;
      if (trueGstRate > 0) {
        if (item.isGstInclusive) {
          lineTaxable = lineTotal / (1 + trueGstRate / 100);
          lineTax = lineTotal - lineTaxable;
        } else {
          lineTaxable = lineTotal;
          lineTax = lineTotal * (trueGstRate / 100);
        }
      }

      const lineCgst = !isInterState ? lineTax / 2 : 0;
      const lineSgst = !isInterState ? lineTax / 2 : 0;

      return {
        ...item,
        lineTotal,
        lineTax,
        taxableUnitPrice: calcQty > 0 ? lineTaxable / calcQty : 0,
        taxableTotalPrice: lineTaxable,
        cgstAmount: lineCgst,
        sgstAmount: lineSgst,
      };
    });

    const processedServices = selectedServices.map((s) => {
      const sAmount = Number(s.amount) || 0;
      const sGstRate = invoiceType === 'NON_GST' ? 0 : Number(s.gstRate) || 0;
      let sTaxable = sAmount;
      let sTax = 0;
      if (sGstRate > 0) {
        if (s.isGstInclusive) {
          sTaxable = sAmount / (1 + sGstRate / 100);
          sTax = sAmount - sTaxable;
        } else {
          sTaxable = sAmount;
          sTax = sAmount * (sGstRate / 100);
        }
      }

      const sCgst = !isInterState ? sTax / 2 : 0;
      const sSgst = !isInterState ? sTax / 2 : 0;

      return {
        ...s,
        sAmount,
        sTax,
        taxableAmount: sTaxable,
        cgstAmount: sCgst,
        sgstAmount: sSgst,
      };
    });

    const itemsTaxable = processedCart.reduce((acc, i) => acc + i.taxableTotalPrice, 0);
    const servicesTaxable = processedServices.reduce((acc, s) => acc + s.taxableAmount, 0);
    const subtotal = Number((itemsTaxable + servicesTaxable).toFixed(2));
    const discountAmount = Math.max(0, Number(discount) || 0);
    const taxableAmount = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));
    const discountFactor = subtotal > 0 && discountAmount > 0 ? Math.max(0, taxableAmount / subtotal) : 1;

    const rawTax =
      processedCart.reduce((acc, i) => acc + i.lineTax, 0) +
      processedServices.reduce((acc, s) => acc + s.sTax, 0);
    const rawCgst =
      processedCart.reduce((acc, i) => acc + i.cgstAmount, 0) +
      processedServices.reduce((acc, s) => acc + s.cgstAmount, 0);
    const rawSgst =
      processedCart.reduce((acc, i) => acc + i.sgstAmount, 0) +
      processedServices.reduce((acc, s) => acc + s.sgstAmount, 0);

    const taxAmount = Number((rawTax * discountFactor).toFixed(2));
    const cgstAmount = Number((rawCgst * discountFactor).toFixed(2));
    const sgstAmount = Number((rawSgst * discountFactor).toFixed(2));
    const servicesTotal = processedServices.reduce((acc, s) => acc + s.sAmount, 0);
    const grandTotal = Math.max(0, Number((taxableAmount + taxAmount).toFixed(2)));

    return {
      isInterState,
      subtotal,
      discountAmount,
      taxableAmount,
      taxAmount,
      cgstAmount,
      sgstAmount,
      servicesTotal,
      grandTotal,
      processedCart,
      processedServices,
    };
  }, [customers, selectedCustomerId, cart, invoiceType, selectedServices, discount]);

  const handleSaveQuotation = useCallback(async () => {
    if (!selectedCustomerId) {
      toast.error('Please select a customer');
      return;
    }
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        customerId: selectedCustomerId,
        invoiceType,
        items: totals.processedCart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          taxableUnitPrice: item.taxableUnitPrice,
          taxableTotalPrice: item.taxableTotalPrice,
          gstRate: item.gstRate,
          cgstAmount: item.cgstAmount,
          sgstAmount: item.sgstAmount,
          wattage: item.wattage || 0,
        })),
        subtotal: totals.subtotal,
        discount: totals.discountAmount,
        taxableAmount: totals.taxableAmount,
        taxRate: 0,
        taxAmount: totals.taxAmount,
        cgstAmount: totals.cgstAmount,
        sgstAmount: totals.sgstAmount,
        services: totals.processedServices.map((s) => ({
          name: s.name,
          amount: Number(s.amount) || 0,
          gstRate: Number(s.gstRate) || 0,
          cgstAmount: s.cgstAmount,
          sgstAmount: s.sgstAmount,
          taxableAmount: s.taxableAmount,
          isGstInclusive: Boolean(s.isGstInclusive),
        })),
        grandTotal: totals.grandTotal,
        validUntil: validUntil || undefined,
      };

      if (mode === 'edit' && quotationId) {
        await QuotationModel.update(quotationId, payload);
        toast.success('Quotation updated');
      } else {
        await QuotationModel.create(payload);
        toast.success('Quotation generated');
      }
      navigate('/quotations');
    } catch (error) {
      toast.error(extractApiError(error, 'Error saving quotation'));
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedCustomerId, cart.length, invoiceType, totals, validUntil, mode, quotationId, navigate]);

  return {
    mode,
    customers,
    products,
    selectedCustomerId,
    setSelectedCustomerId,
    customerSearch,
    setCustomerSearch,
    showCustomerDropdown,
    setShowCustomerDropdown,
    cart,
    selectedProductId,
    setSelectedProductId,
    productSearch,
    setProductSearch,
    showProductDropdown,
    setShowProductDropdown,
    quantityInput,
    setQuantityInput,
    discount,
    setDiscount,
    invoiceType,
    setInvoiceType,
    validUntil,
    setValidUntil,
    selectedServices,
    setSelectedServices,
    isSubmitting,
    isAddCustomerModalOpen,
    setIsAddCustomerModalOpen,
    newCustomerData,
    setNewCustomerData,
    isSubmittingCustomer,
    handleAddCustomerSubmit,
    addToCart,
    removeFromCart,
    updateItemPrice,
    totals,
    handleSaveQuotation,
    goBack: () => navigate('/quotations'),
  };
}

export type QuotationFormController = ReturnType<typeof useQuotationFormController>;
