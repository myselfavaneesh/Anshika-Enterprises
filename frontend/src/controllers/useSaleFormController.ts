import { useCallback, useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BusinessProfileModel,
  CustomerModel,
  InventoryModel,
  ProductModel,
  QuotationModel,
  SaleModel,
} from '../models';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { calculateLineMetrics, calculateServiceTax, SHOP_STATE_CODE } from '../core/utils/gstCalculator';
import type {
  ComboGroup,
  Customer,
  Product,
  ProductUnit,
  Sale,
  SalePayment,
  SaleServiceLine,
} from '../models/types';

export interface PosCartItem {
  lineId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  isGstInclusive: boolean;
  wattage: number;
  serialNumbers: string[];
  comboGroupId?: string | null;
}

export interface UseSaleFormOptions {
  mode: 'create' | 'edit';
  saleId?: string;
}

export const PAYMENT_MODES = [
  'CASH',
  'UPI',
  'BANK',
  'CREDIT_CARD',
  'CHEQUE',
  'BAJAJ_FINANCE',
  'SCRAP',
] as const;

function makeLineId(productId: string) {
  return `${productId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useSaleFormController({ mode, saleId }: UseSaleFormOptions) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const quotationId = mode === 'create' ? searchParams.get('quotationId') : null;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Master data
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shopStateCode, setShopStateCode] = useState(SHOP_STATE_CODE);
  const [shopGstin, setShopGstin] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');

  // Form core state
  const [customerId, setCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const [invoiceType, setInvoiceType] = useState<'GST' | 'NON_GST' | 'COMPOSITION'>('COMPOSITION');
  const [cartItems, setCartItems] = useState<PosCartItem[]>([]);
  const [comboGroups, setComboGroups] = useState<ComboGroup[]>([]);
  const [services, setServices] = useState<SaleServiceLine[]>([]);
  const [discount, setDiscount] = useState<string>('0');
  const [payments, setPayments] = useState<SalePayment[]>([{ paymentMode: 'CASH', amount: 0 }]);

  // Compliance fields
  const [placeOfSupply, setPlaceOfSupply] = useState('');
  const [placeOfSupplyCode, setPlaceOfSupplyCode] = useState('');
  const [eInvoiceAckNo, setEInvoiceAckNo] = useState('');
  const [eWayBillNo, setEWayBillNo] = useState('');

  // Search & dialogs
  const [productSearch, setProductSearch] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  // Serials Dialog state
  const [selectedProductForSerials, setSelectedProductForSerials] = useState<Product | null>(null);
  const [availableSerials, setAvailableSerials] = useState<ProductUnit[]>([]);
  const [loadingSerials, setLoadingSerials] = useState(false);
  const [chosenSerials, setChosenSerials] = useState<string[]>([]);
  const [serialSearchTerm, setSerialSearchTerm] = useState('');
  const [quickSerialInput, setQuickSerialInput] = useState('');
  const [quickSerialLoading, setQuickSerialLoading] = useState(false);

  // Quantity Dialog state (non-serialized products)
  const [selectedProductForQty, setSelectedProductForQty] = useState<Product | null>(null);
  const [qtyDialogCount, setQtyDialogCount] = useState('1');
  const [qtyDialogPrice, setQtyDialogPrice] = useState('0');
  const [quickAddQtyAmount, setQuickAddQtyAmount] = useState('');
  const [quickQtyLoading, setQuickQtyLoading] = useState(false);

  // Quick Add Customer Dialog
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustGstin, setNewCustGstin] = useState('');
  const [newCustStateCode, setNewCustStateCode] = useState('');
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  // Quick Inward Modal (F7)
  const [isQuickInwardOpen, setIsQuickInwardOpen] = useState(false);
  const [quickInwardProductId, setQuickInwardProductId] = useState('');
  const [quickInwardQty, setQuickInwardQty] = useState('1');
  const [quickInwardSerials, setQuickInwardSerials] = useState('');
  const [quickInwardInvoice, setQuickInwardInvoice] = useState('');
  const [submittingQuickInward, setSubmittingQuickInward] = useState(false);

  // Combo Package Dialog
  const [isComboModalOpen, setIsComboModalOpen] = useState(false);
  const [comboName, setComboName] = useState('');
  const [comboTotalPrice, setComboTotalPrice] = useState('');
  const [comboGstInclusive, setComboGstInclusive] = useState(true);
  const [comboSelectedLineIds, setComboSelectedLineIds] = useState<string[]>([]);

  // Post-sale WhatsApp modal
  const [createdSale, setCreatedSale] = useState<Sale | null>(null);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  const reloadProducts = useCallback(async () => {
    const list = await ProductModel.listLite();
    setProducts(list);
    return list;
  }, []);

  // Load initial data
  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      try {
        const [custList, prodList, profile] = await Promise.all([
          CustomerModel.list(true),
          ProductModel.listLite(),
          BusinessProfileModel.getCompact().catch(() => null),
        ]);
        if (!active) return;

        setCustomers(custList);
        setProducts(prodList);

        if (profile) {
          setShopStateCode(profile.stateCode || SHOP_STATE_CODE);
          setShopGstin(profile.gstin || '');
          if (mode === 'create') {
            if (profile.gstType === 'COMPOSITION') setInvoiceType('COMPOSITION');
            else if (profile.gstType === 'REGULAR') setInvoiceType('GST');
            else setInvoiceType('NON_GST');
          }
        }

        if (mode === 'edit' && saleId) {
          const sale = await SaleModel.getById(saleId);
          if (!active) return;

          setInvoiceNumber(sale.invoiceNumber || '');
          const cid = getEntityId(sale.customerId);
          setCustomerId(cid);
          if (sale.customerId) {
            setCustomerSearch(sale.customerId.name || '');
          }
          const loadedType = (sale.invoiceType || 'COMPOSITION') as 'GST' | 'NON_GST' | 'COMPOSITION';
          setInvoiceType(loadedType);
          setDiscount(String(sale.discount || 0));
          setPlaceOfSupply(sale.placeOfSupply || '');
          setPlaceOfSupplyCode(sale.placeOfSupplyCode || '');
          setEInvoiceAckNo(sale.eInvoiceAckNo || '');
          setEWayBillNo(sale.eWayBillNo || '');

          const loadedItems: PosCartItem[] = (sale.items || []).map((item: any) => {
            const rawProd = item.product || item.productId;
            const pid = getEntityId(rawProd);
            const matchedProd =
              prodList.find((p) => getEntityId(p) === pid) ||
              (rawProd && typeof rawProd === 'object' ? rawProd : null);
            return {
              lineId: makeLineId(pid),
              product: matchedProd || {
                _id: pid,
                id: pid,
                name: item.productName || 'Product',
                sku: '',
                unit: item.unit || 'PC',
                gstRate: Number(item.gstRate || 0),
                trackSerials: (item.serialNumbers || []).length > 0,
                lowStockThreshold: 0,
                purchasePrice: 0,
                sellingPrice: Number(item.unitPrice || 0),
                isGstInclusive: true,
                wattage: Number(item.wattage || 0),
                categoryId: null,
              },
              quantity: Number(item.quantity || 1),
              unitPrice: Number(item.unitPrice || 0),
              isGstInclusive: matchedProd?.isGstInclusive ?? true,
              wattage: Number(item.wattage || matchedProd?.wattage || 0),
              serialNumbers: Array.isArray(item.serialNumbers) ? item.serialNumbers : [],
              comboGroupId: item.comboGroupId || null,
            };
          });
          setCartItems(loadedItems);

          if (Array.isArray((sale as any).comboGroups)) {
            setComboGroups(
              (sale as any).comboGroups.map((g: any) => ({
                internalId: g.internalId || getEntityId(g),
                name: g.name,
                totalPrice: Number(g.totalPrice || 0),
                isGstInclusive: Boolean(g.isGstInclusive),
              }))
            );
          }

          if (Array.isArray(sale.services)) {
            setServices(
              sale.services.map((s) => ({
                name: s.name,
                amount: Number(s.amount || 0),
                gstRate: Number(s.gstRate || 0),
                isGstInclusive: Boolean(s.isGstInclusive),
              }))
            );
          }

          if (Array.isArray(sale.payments) && sale.payments.length > 0) {
            setPayments(
              sale.payments.map((p) => ({
                paymentMode: p.paymentMode || 'CASH',
                amount: Number(p.amount || 0),
                referenceNumber: p.referenceNumber || '',
                emiProvider: p.emiProvider || '',
                emiReferenceNumber: p.emiReferenceNumber || '',
              }))
            );
          }
        } else if (mode === 'create' && quotationId) {
          const quotation = await QuotationModel.getById(quotationId);
          if (!active) return;

          const cid = getEntityId(quotation.customerId);
          setCustomerId(cid);
          if (quotation.customerId) {
            setCustomerSearch(quotation.customerId.name || '');
          }
          setInvoiceType((quotation.invoiceType || 'COMPOSITION') as 'GST' | 'NON_GST' | 'COMPOSITION');
          setDiscount(String(quotation.discount || 0));

          const loadedItems: PosCartItem[] = (quotation.items || []).map((item: any) => {
            const rawProd = item.product || item.productId;
            const pid = getEntityId(rawProd);
            const matchedProd = prodList.find((p) => getEntityId(p) === pid) || rawProd;
            return {
              lineId: makeLineId(pid),
              product: matchedProd,
              quantity: Number(item.quantity || 1),
              unitPrice: Number(item.unitPrice || matchedProd?.sellingPrice || 0),
              isGstInclusive: matchedProd?.isGstInclusive ?? true,
              wattage: Number(item.wattage || matchedProd?.wattage || 0),
              serialNumbers: [],
              comboGroupId: item.comboGroupId || null,
            };
          });
          setCartItems(loadedItems);

          if (Array.isArray((quotation as any).comboGroups)) {
            setComboGroups(
              (quotation as any).comboGroups.map((g: any) => ({
                internalId: g.internalId || getEntityId(g),
                name: g.name,
                totalPrice: Number(g.totalPrice || 0),
                isGstInclusive: Boolean(g.isGstInclusive),
              }))
            );
          }

          if (Array.isArray(quotation.services)) {
            setServices(
              quotation.services.map((s) => ({
                name: s.name,
                amount: Number(s.amount || 0),
                gstRate: Number(s.gstRate || 0),
                isGstInclusive: Boolean(s.isGstInclusive),
              }))
            );
          }
          toast.success(`Loaded Quotation ${quotation.quotationNumber}. Please verify serial numbers before billing.`);
        }
      } catch (err) {
        if (active) {
          toast.error(extractApiError(err, 'Failed to initialize POS workspace'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [mode, saleId, quotationId]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => getEntityId(c) === customerId) || null,
    [customers, customerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers.slice(0, 20);
    return customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.gstNumber || '').toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [customers, customerSearch]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 25);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.hsnCode || '').toLowerCase().includes(q)
      )
      .slice(0, 25);
  }, [products, productSearch]);

  const filteredSerials = useMemo(() => {
    const q = serialSearchTerm.trim().toLowerCase();
    if (!q) return availableSerials;
    return availableSerials.filter((s) => s.serialNumber.toLowerCase().includes(q));
  }, [availableSerials, serialSearchTerm]);

  // Combo-aware pricing + GST totals
  const billingSummary = useMemo(() => {
    const isBillOfSupply = invoiceType === 'COMPOSITION';
    const isTaxExempt = invoiceType === 'NON_GST' || isBillOfSupply;

    const custGstCode =
      selectedCustomer?.stateCode ||
      (selectedCustomer?.gstNumber && selectedCustomer.gstNumber.length >= 2
        ? selectedCustomer.gstNumber.substring(0, 2)
        : '') ||
      placeOfSupplyCode;

    const isInterState = !isTaxExempt && Boolean(custGstCode) && custGstCode !== shopStateCode;

    // Proportional combo unitPrice allocation on effective display calculation
    const comboAdjustedRates = new Map<string, { unitPrice: number; isGstInclusive: boolean }>();
    for (const group of comboGroups) {
      const groupLines = cartItems.filter((item) => item.comboGroupId === group.internalId);
      if (groupLines.length === 0) continue;

      const weights = groupLines.map((line) => {
        const effQty = (line.wattage || 0) > 0 ? line.quantity * line.wattage : line.quantity;
        const baseRate = Number(line.product.sellingPrice || 1);
        return Math.max(0.01, baseRate * effQty);
      });
      const weightSum = weights.reduce((a, b) => a + b, 0);

      let allocatedSoFar = 0;
      groupLines.forEach((line, idx) => {
        const effQty = (line.wattage || 0) > 0 ? line.quantity * line.wattage : line.quantity;
        let targetLineTotal: number;
        if (idx === groupLines.length - 1) {
          targetLineTotal = Number((group.totalPrice - allocatedSoFar).toFixed(2));
        } else {
          targetLineTotal = Number(((group.totalPrice * weights[idx]) / weightSum).toFixed(2));
          allocatedSoFar += targetLineTotal;
        }
        const computedUnitPrice = effQty > 0 ? Number((targetLineTotal / effQty).toFixed(4)) : 0;
        comboAdjustedRates.set(line.lineId, {
          unitPrice: computedUnitPrice,
          isGstInclusive: group.isGstInclusive,
        });
      });
    }

    const computedItems = cartItems.map((item) => {
      const override = comboAdjustedRates.get(item.lineId);
      const effectiveUnitPrice = override ? override.unitPrice : item.unitPrice;
      const effectiveInclusive = override ? override.isGstInclusive : item.isGstInclusive;

      const calc = calculateLineMetrics({
        unitPrice: effectiveUnitPrice,
        quantity: item.quantity,
        wattage: item.wattage,
        gstRate: Number(item.product.gstRate || 0),
        isGstInclusive: effectiveInclusive,
        isTaxExempt,
        isInterState,
      });

      return {
        ...item,
        effectiveUnitPrice,
        calc,
      };
    });

    const computedServices = services.map((svc) => {
      const calc = calculateServiceTax(
        Number(svc.amount || 0),
        Number(svc.gstRate || 0),
        svc.isGstInclusive,
        isTaxExempt,
        isInterState
      );
      return { ...svc, calc };
    });

    const itemsTaxable = computedItems.reduce((acc, c) => acc + c.calc.taxableTotalPrice, 0);
    const itemsCgst = computedItems.reduce((acc, c) => acc + c.calc.cgstAmount, 0);
    const itemsSgst = computedItems.reduce((acc, c) => acc + c.calc.sgstAmount, 0);
    const itemsIgst = computedItems.reduce((acc, c) => acc + c.calc.igstAmount, 0);
    const itemsGross = computedItems.reduce((acc, c) => acc + c.calc.totalPrice, 0);

    const servicesTaxable = computedServices.reduce((acc, s) => acc + s.calc.taxableAmount, 0);
    const servicesCgst = computedServices.reduce((acc, s) => acc + s.calc.cgstAmount, 0);
    const servicesSgst = computedServices.reduce((acc, s) => acc + s.calc.sgstAmount, 0);
    const servicesIgst = computedServices.reduce((acc, s) => acc + s.calc.igstAmount, 0);
    const servicesGross = computedServices.reduce((acc, s) => acc + s.calc.totalAmount, 0);

    const subtotal = Number((itemsTaxable + servicesTaxable).toFixed(2));
    const discountNum = Math.max(0, Number(discount || 0));
    const taxableAmount = Math.max(0, Number((subtotal - discountNum).toFixed(2)));

    // Discount factor applies proportionally to tax if discount > 0 and subtotal > 0
    const discountFactor = subtotal > 0 && discountNum > 0 ? Math.max(0, taxableAmount / subtotal) : 1;
    const cgstAmount = isTaxExempt ? 0 : Number(((itemsCgst + servicesCgst) * discountFactor).toFixed(2));
    const sgstAmount = isTaxExempt ? 0 : Number(((itemsSgst + servicesSgst) * discountFactor).toFixed(2));
    const igstAmount = isTaxExempt ? 0 : Number(((itemsIgst + servicesIgst) * discountFactor).toFixed(2));
    const taxAmount = Number((cgstAmount + sgstAmount + igstAmount).toFixed(2));

    const preRoundTotal = Number((taxableAmount + taxAmount).toFixed(2));
    const grandTotal = Math.round(preRoundTotal);
    const roundOff = Number((grandTotal - preRoundTotal).toFixed(2));
    const effectiveTaxRate =
      taxableAmount > 0 && !isTaxExempt ? Number(((taxAmount / taxableAmount) * 100).toFixed(2)) : 0;

    const totalPaid = Number(
      payments.reduce((sum, p) => sum + Number(p.amount || 0), 0).toFixed(2)
    );
    const balanceDue = Number(Math.max(0, grandTotal - totalPaid).toFixed(2));

    return {
      isBillOfSupply,
      isTaxExempt,
      isInterState,
      itemsGross: Number(itemsGross.toFixed(2)),
      servicesGross: Number(servicesGross.toFixed(2)),
      subtotal,
      discountNum,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      taxAmount,
      roundOff,
      grandTotal,
      effectiveTaxRate,
      totalPaid,
      balanceDue,
      computedItems,
      computedServices,
    };
  }, [cartItems, comboGroups, services, discount, invoiceType, selectedCustomer, shopStateCode, placeOfSupplyCode, payments]);

  // Open serial picker or quantity modal for a selected product
  const handleProductSelect = useCallback(
    async (product: Product, preselectSerial?: string) => {
      setShowProductDropdown(false);
      setProductSearch('');
      const pid = getEntityId(product);

      if (product.trackSerials) {
        setSelectedProductForSerials(product);
        setSerialSearchTerm('');
        setQuickSerialInput('');
        setLoadingSerials(true);

        const existingCartLine = cartItems.find((c) => getEntityId(c.product) === pid);
        const existingSerials = existingCartLine ? [...existingCartLine.serialNumbers] : [];
        if (preselectSerial && !existingSerials.includes(preselectSerial)) {
          existingSerials.push(preselectSerial);
        }
        setChosenSerials(existingSerials);

        try {
          const units = await InventoryModel.getSerials(pid, 'IN_STOCK');
          // In edit mode, ensure already-sold serials from this sale remain selectable
          const mergedUnits = [...units];
          for (const sn of existingSerials) {
            if (!mergedUnits.some((u) => u.serialNumber === sn)) {
              mergedUnits.unshift({
                _id: sn,
                id: sn,
                productId: pid,
                serialNumber: sn,
                status: 'IN_STOCK',
              });
            }
          }
          setAvailableSerials(mergedUnits);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to fetch available serial numbers'));
        } finally {
          setLoadingSerials(false);
        }
      } else {
        setSelectedProductForQty(product);
        const existingLine = cartItems.find((c) => getEntityId(c.product) === pid && !c.comboGroupId);
        setQtyDialogCount(String(existingLine ? existingLine.quantity + 1 : 1));
        setQtyDialogPrice(String(existingLine ? existingLine.unitPrice : product.sellingPrice || 0));
        setQuickAddQtyAmount('');
      }
    },
    [cartItems]
  );

  // Barcode / SKU / Serial lookup via Enter or Camera scan
  const handleBarcodeOrSerialScan = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;

      const bySku = products.find((p) => p.sku.toLowerCase() === code.toLowerCase());
      if (bySku) {
        await handleProductSelect(bySku);
        return;
      }

      try {
        const res = await InventoryModel.serialLookup(code);
        const unit = res?.unit || res;
        if (unit && unit.productId) {
          const pid = getEntityId(unit.productId);
          const matchedProd =
            products.find((p) => getEntityId(p) === pid) ||
            (typeof unit.productId === 'object' ? unit.productId : null);
          if (matchedProd) {
            if (unit.status && unit.status !== 'IN_STOCK' && mode === 'create') {
              toast.error(`Serial ${unit.serialNumber} is currently ${unit.status}`);
              return;
            }
            await handleProductSelect(matchedProd, unit.serialNumber);
            return;
          }
        }
        toast.error(`No product or serial found for "${code}"`);
      } catch {
        toast.error(`No product or serial found for "${code}"`);
      }
    },
    [products, handleProductSelect, mode]
  );

  const handleProductSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (productSearch.trim()) {
        handleBarcodeOrSerialScan(productSearch);
      }
    }
  };

  const confirmSerialSelection = () => {
    if (!selectedProductForSerials) return;
    if (chosenSerials.length === 0) {
      toast.error('Please select at least one serial number');
      return;
    }

    const pid = getEntityId(selectedProductForSerials);
    setCartItems((prev) => {
      const idx = prev.findIndex((item) => getEntityId(item.product) === pid);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          serialNumbers: chosenSerials,
          quantity: chosenSerials.length,
        };
        return next;
      }
      return [
        ...prev,
        {
          lineId: makeLineId(pid),
          product: selectedProductForSerials,
          quantity: chosenSerials.length,
          unitPrice: Number(selectedProductForSerials.sellingPrice || 0),
          isGstInclusive: selectedProductForSerials.isGstInclusive ?? true,
          wattage: Number(selectedProductForSerials.wattage || 0),
          serialNumbers: chosenSerials,
        },
      ];
    });
    setSelectedProductForSerials(null);
  };

  const handleQuickAddSerialInDialog = async () => {
    if (!selectedProductForSerials) return;
    const rawList = quickSerialInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawList.length === 0) {
      toast.error('Enter at least one serial number to stock-in');
      return;
    }

    const pid = getEntityId(selectedProductForSerials);
    setQuickSerialLoading(true);
    try {
      await InventoryModel.stockIn({
        productId: pid,
        serialNumbers: rawList,
        purchaseInvoiceNumber: 'POS-QUICK-IN',
      });
      toast.success(`Added ${rawList.length} serial(s) to stock`);
      const updatedUnits = await InventoryModel.getSerials(pid, 'IN_STOCK');
      setAvailableSerials(updatedUnits);
      setChosenSerials((prev) => Array.from(new Set([...prev, ...rawList])));
      setQuickSerialInput('');
      await reloadProducts();
    } catch (err) {
      toast.error(extractApiError(err, 'Quick stock-in failed'));
    } finally {
      setQuickSerialLoading(false);
    }
  };

  const confirmQtySelection = () => {
    if (!selectedProductForQty) return;
    const qty = Math.max(1, Math.floor(Number(qtyDialogCount || 1)));
    const price = Math.max(0, Number(qtyDialogPrice || 0));
    const pid = getEntityId(selectedProductForQty);

    setCartItems((prev) => {
      const idx = prev.findIndex((item) => getEntityId(item.product) === pid && !item.comboGroupId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: qty, unitPrice: price };
        return next;
      }
      return [
        ...prev,
        {
          lineId: makeLineId(pid),
          product: selectedProductForQty,
          quantity: qty,
          unitPrice: price,
          isGstInclusive: selectedProductForQty.isGstInclusive ?? true,
          wattage: Number(selectedProductForQty.wattage || 0),
          serialNumbers: [],
        },
      ];
    });
    setSelectedProductForQty(null);
  };

  const handleQuickAddQtyInDialog = async () => {
    if (!selectedProductForQty) return;
    const addQty = Math.floor(Number(quickAddQtyAmount || 0));
    if (addQty <= 0) {
      toast.error('Enter a valid quantity to inward');
      return;
    }
    const pid = getEntityId(selectedProductForQty);
    setQuickQtyLoading(true);
    try {
      await InventoryModel.stockIn({
        productId: pid,
        quantity: addQty,
        purchaseInvoiceNumber: 'POS-QUICK-IN',
      });
      toast.success(`Added ${addQty} unit(s) to stock`);
      const refreshed = await reloadProducts();
      const updatedProd = refreshed.find((p) => getEntityId(p) === pid);
      if (updatedProd) setSelectedProductForQty(updatedProd);
      setQuickAddQtyAmount('');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to inward stock'));
    } finally {
      setQuickQtyLoading(false);
    }
  };

  const handleQuickCreateCustomer = async () => {
    if (!newCustName.trim()) {
      toast.error('Customer name is required');
      return;
    }
    setCreatingCustomer(true);
    try {
      const created = await CustomerModel.create({
        name: newCustName.trim(),
        phone: newCustPhone.trim() || undefined,
        address: newCustAddress.trim() || undefined,
        gstNumber: newCustGstin.trim() || undefined,
        stateCode: newCustStateCode.trim() || undefined,
      });
      setCustomers((prev) => [created, ...prev]);
      const cid = getEntityId(created);
      setCustomerId(cid);
      setCustomerSearch(created.name);
      setIsCustomerModalOpen(false);
      setNewCustName('');
      setNewCustPhone('');
      setNewCustAddress('');
      setNewCustGstin('');
      setNewCustStateCode('');
      toast.success(`Customer ${created.name} added & selected`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create customer'));
    } finally {
      setCreatingCustomer(false);
    }
  };

  const handleSubmitQuickInward = async () => {
    if (!quickInwardProductId) {
      toast.error('Please select a product');
      return;
    }
    const targetProd = products.find((p) => getEntityId(p) === quickInwardProductId);
    if (!targetProd) return;

    setSubmittingQuickInward(true);
    try {
      if (targetProd.trackSerials) {
        const serials = quickInwardSerials
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (serials.length === 0) {
          toast.error('Enter at least one serial number');
          setSubmittingQuickInward(false);
          return;
        }
        await InventoryModel.stockIn({
          productId: quickInwardProductId,
          serialNumbers: serials,
          purchaseInvoiceNumber: quickInwardInvoice.trim() || 'POS-QUICK-IN',
        });
        toast.success(`Inwarded ${serials.length} unit(s) for ${targetProd.name}`);
      } else {
        const qty = Math.floor(Number(quickInwardQty || 0));
        if (qty <= 0) {
          toast.error('Quantity must be at least 1');
          setSubmittingQuickInward(false);
          return;
        }
        await InventoryModel.stockIn({
          productId: quickInwardProductId,
          quantity: qty,
          purchaseInvoiceNumber: quickInwardInvoice.trim() || 'POS-QUICK-IN',
        });
        toast.success(`Inwarded ${qty} unit(s) for ${targetProd.name}`);
      }
      await reloadProducts();
      setIsQuickInwardOpen(false);
      setQuickInwardSerials('');
      setQuickInwardQty('1');
      setQuickInwardInvoice('');
    } catch (err) {
      toast.error(extractApiError(err, 'Quick inward failed'));
    } finally {
      setSubmittingQuickInward(false);
    }
  };

  const openComboDialog = () => {
    if (cartItems.length < 2) {
      toast.error('Add at least 2 items to cart to bundle them into a Combo Package');
      return;
    }
    setComboSelectedLineIds(cartItems.filter((c) => !c.comboGroupId).map((c) => c.lineId));
    setComboName('Combo Package');
    setComboTotalPrice(String(Math.round(billingSummary.itemsGross)));
    setComboGstInclusive(true);
    setIsComboModalOpen(true);
  };

  const confirmCreateCombo = () => {
    if (!comboName.trim()) {
      toast.error('Enter a combo package name');
      return;
    }
    const price = Number(comboTotalPrice || 0);
    if (price <= 0) {
      toast.error('Enter a valid combo package price');
      return;
    }
    if (comboSelectedLineIds.length < 2) {
      toast.error('Select at least 2 items for the combo package');
      return;
    }

    const internalId = `combo-${Date.now()}`;
    const newGroup: ComboGroup = {
      internalId,
      name: comboName.trim(),
      totalPrice: price,
      isGstInclusive: comboGstInclusive,
    };

    setComboGroups((prev) => [...prev, newGroup]);
    setCartItems((prev) =>
      prev.map((item) =>
        comboSelectedLineIds.includes(item.lineId)
          ? { ...item, comboGroupId: internalId }
          : item
      )
    );
    setIsComboModalOpen(false);
    toast.success(`Bundled ${comboSelectedLineIds.length} items into "${newGroup.name}"`);
  };

  const removeComboGroup = (groupId: string) => {
    setComboGroups((prev) => prev.filter((g) => g.internalId !== groupId));
    setCartItems((prev) =>
      prev.map((item) =>
        item.comboGroupId === groupId ? { ...item, comboGroupId: null } : item
      )
    );
  };

  const updateCartItemField = (
    lineId: string,
    patch: Partial<Pick<PosCartItem, 'quantity' | 'unitPrice' | 'wattage' | 'isGstInclusive'>>
  ) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.lineId !== lineId) return item;
        return { ...item, ...patch };
      })
    );
  };

  const removeCartItem = (lineId: string) => {
    setCartItems((prev) => prev.filter((item) => item.lineId !== lineId));
  };

  const addServiceLine = () => {
    setServices((prev) => [
      ...prev,
      { name: 'Installation / Fitting Charge', amount: 0, gstRate: 18, isGstInclusive: true },
    ]);
  };

  const updateServiceLine = (index: number, patch: Partial<SaleServiceLine>) => {
    setServices((prev) => prev.map((svc, idx) => (idx === index ? { ...svc, ...patch } : svc)));
  };

  const removeServiceLine = (index: number) => {
    setServices((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addPaymentSplit = () => {
    const remaining = Math.max(0, billingSummary.balanceDue);
    setPayments((prev) => [...prev, { paymentMode: 'UPI', amount: remaining }]);
  };

  const updatePaymentSplit = (index: number, patch: Partial<SalePayment>) => {
    setPayments((prev) => prev.map((p, idx) => (idx === index ? { ...p, ...patch } : p)));
  };

  const removePaymentSplit = (index: number) => {
    setPayments((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
  };

  const fillExactBalanceToFirstPayment = () => {
    setPayments((prev) => {
      if (prev.length === 0) return [{ paymentMode: 'CASH', amount: billingSummary.grandTotal }];
      return prev.map((p, idx) =>
        idx === 0 ? { ...p, amount: billingSummary.grandTotal } : { ...p, amount: 0 }
      );
    });
  };

  const resetForNextSale = () => {
    setCartItems([]);
    setComboGroups([]);
    setServices([]);
    setDiscount('0');
    setPayments([{ paymentMode: 'CASH', amount: 0 }]);
    setPlaceOfSupply('');
    setPlaceOfSupplyCode('');
    setEInvoiceAckNo('');
    setEWayBillNo('');
    setCreatedSale(null);
    setShowWhatsAppModal(false);
  };

  const handleSubmit = useCallback(async () => {
    if (!customerId) {
      toast.error('Please select a customer');
      document.getElementById('pos-customer-search')?.focus();
      return;
    }
    if (cartItems.length === 0) {
      toast.error('Please add at least one product to the bill');
      document.getElementById('pos-product-search')?.focus();
      return;
    }

    for (const item of cartItems) {
      if (item.product.trackSerials && item.serialNumbers.length !== item.quantity) {
        toast.error(`Product "${item.product.name}" requires ${item.quantity} serial number(s).`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        customerId,
        invoiceType,
        documentType:
          invoiceType === 'COMPOSITION'
            ? 'BILL_OF_SUPPLY'
            : invoiceType === 'NON_GST'
            ? 'ESTIMATE'
            : 'TAX_INVOICE',
        items: billingSummary.computedItems.map((ci) => ({
          productId: getEntityId(ci.product),
          quantity: ci.quantity,
          unitPrice: Number(ci.effectiveUnitPrice),
          taxableUnitPrice: ci.calc.taxableUnitPrice,
          taxableTotalPrice: ci.calc.taxableTotalPrice,
          totalPrice: ci.calc.totalPrice,
          gstRate: billingSummary.isTaxExempt ? 0 : Number(ci.product.gstRate || 0),
          cgstAmount: ci.calc.cgstAmount,
          sgstAmount: ci.calc.sgstAmount,
          igstAmount: ci.calc.igstAmount,
          hsnCode: ci.product.hsnCode || null,
          unit: ci.product.unit || 'PC',
          wattage: Number(ci.wattage || 0),
          serialNumbers: ci.serialNumbers,
          comboGroupId: ci.comboGroupId || null,
        })),
        services: billingSummary.computedServices.map((svc) => ({
          name: svc.name.trim() || 'Service Charge',
          amount: Number(svc.amount || 0),
          gstRate: billingSummary.isTaxExempt ? 0 : Number(svc.gstRate || 0),
          cgstAmount: svc.calc.cgstAmount,
          sgstAmount: svc.calc.sgstAmount,
          taxableAmount: svc.calc.taxableAmount,
          isGstInclusive: Boolean(svc.isGstInclusive),
        })),
        comboGroups: comboGroups.map((g) => ({
          internalId: g.internalId,
          name: g.name,
          totalPrice: Number(g.totalPrice),
          isGstInclusive: g.isGstInclusive,
        })),
        subtotal: billingSummary.subtotal,
        discount: billingSummary.discountNum,
        taxableAmount: billingSummary.taxableAmount,
        taxRate: billingSummary.effectiveTaxRate,
        taxAmount: billingSummary.taxAmount,
        cgstAmount: billingSummary.cgstAmount,
        sgstAmount: billingSummary.sgstAmount,
        igstAmount: billingSummary.igstAmount,
        roundOff: billingSummary.roundOff,
        grandTotal: billingSummary.grandTotal,
        placeOfSupply: placeOfSupply.trim() || selectedCustomer?.state || null,
        placeOfSupplyCode:
          placeOfSupplyCode.trim() || selectedCustomer?.stateCode || null,
        eInvoiceAckNo: eInvoiceAckNo.trim() || null,
        eWayBillNo: eWayBillNo.trim() || null,
        payments: payments
          .filter((p) => Number(p.amount || 0) > 0)
          .map((p) => ({
            paymentMode: p.paymentMode,
            amount: Number(p.amount),
            referenceNumber: p.referenceNumber || null,
            emiProvider: p.emiProvider || null,
            emiReferenceNumber: p.emiReferenceNumber || null,
          })),
        allowQuickInward: true,
      };

      if (mode === 'edit' && saleId) {
        await SaleModel.update(saleId, payload);
        toast.success('Invoice updated successfully!');
        window.open(`/sales/${saleId}/print`, '_blank');
        navigate('/sales');
      } else if (quotationId) {
        const result = await QuotationModel.convertToSale(quotationId, payload);
        toast.success('Quotation converted & invoice saved!');
        setCreatedSale(result);
        setShowWhatsAppModal(true);
      } else {
        const result = await SaleModel.create(payload);
        toast.success('Invoice generated successfully!');
        setCreatedSale(result);
        setShowWhatsAppModal(true);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save invoice'));
    } finally {
      setSubmitting(false);
    }
  }, [
    customerId,
    cartItems,
    invoiceType,
    billingSummary,
    comboGroups,
    placeOfSupply,
    placeOfSupplyCode,
    eInvoiceAckNo,
    eWayBillNo,
    selectedCustomer,
    payments,
    mode,
    saleId,
    quotationId,
    navigate,
  ]);

  // Global POS keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        document.getElementById('pos-product-search')?.focus();
      } else if (e.key === 'F2') {
        e.preventDefault();
        document.getElementById('pos-customer-search')?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        setIsCustomerModalOpen(true);
      } else if (e.key === 'F7' && mode === 'create') {
        e.preventDefault();
        setIsQuickInwardOpen(true);
      } else if (e.key === 'F9') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Escape') {
        setShowCustomerDropdown(false);
        setShowProductDropdown(false);
        setSelectedProductForSerials(null);
        setSelectedProductForQty(null);
        setIsCustomerModalOpen(false);
        setIsQuickInwardOpen(false);
        setIsComboModalOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, handleSubmit]);

  return {
    mode,
    loading,
    submitting,
    invoiceNumber,
    shopGstin,
    shopStateCode,
    customers,
    products,
    customerId,
    setCustomerId,
    selectedCustomer,
    customerSearch,
    setCustomerSearch,
    showCustomerDropdown,
    setShowCustomerDropdown,
    filteredCustomers,
    invoiceType,
    setInvoiceType,
    cartItems,
    comboGroups,
    services,
    discount,
    setDiscount,
    payments,
    placeOfSupply,
    setPlaceOfSupply,
    placeOfSupplyCode,
    setPlaceOfSupplyCode,
    eInvoiceAckNo,
    setEInvoiceAckNo,
    eWayBillNo,
    setEWayBillNo,
    productSearch,
    setProductSearch,
    showProductDropdown,
    setShowProductDropdown,
    filteredProducts,
    billingSummary,
    handleProductSelect,
    handleBarcodeOrSerialScan,
    handleProductSearchKeyDown,
    // Serials dialog
    selectedProductForSerials,
    setSelectedProductForSerials,
    availableSerials,
    filteredSerials,
    loadingSerials,
    chosenSerials,
    setChosenSerials,
    serialSearchTerm,
    setSerialSearchTerm,
    quickSerialInput,
    setQuickSerialInput,
    quickSerialLoading,
    confirmSerialSelection,
    handleQuickAddSerialInDialog,
    // Quantity dialog
    selectedProductForQty,
    setSelectedProductForQty,
    qtyDialogCount,
    setQtyDialogCount,
    qtyDialogPrice,
    setQtyDialogPrice,
    quickAddQtyAmount,
    setQuickAddQtyAmount,
    quickQtyLoading,
    confirmQtySelection,
    handleQuickAddQtyInDialog,
    // Quick Add Customer dialog
    isCustomerModalOpen,
    setIsCustomerModalOpen,
    newCustName,
    setNewCustName,
    newCustPhone,
    setNewCustPhone,
    newCustAddress,
    setNewCustAddress,
    newCustGstin,
    setNewCustGstin,
    newCustStateCode,
    setNewCustStateCode,
    creatingCustomer,
    handleQuickCreateCustomer,
    // Quick Inward modal
    isQuickInwardOpen,
    setIsQuickInwardOpen,
    quickInwardProductId,
    setQuickInwardProductId,
    quickInwardQty,
    setQuickInwardQty,
    quickInwardSerials,
    setQuickInwardSerials,
    quickInwardInvoice,
    setQuickInwardInvoice,
    submittingQuickInward,
    handleSubmitQuickInward,
    // Combo modal
    isComboModalOpen,
    setIsComboModalOpen,
    comboName,
    setComboName,
    comboTotalPrice,
    setComboTotalPrice,
    comboGstInclusive,
    setComboGstInclusive,
    comboSelectedLineIds,
    setComboSelectedLineIds,
    openComboDialog,
    confirmCreateCombo,
    removeComboGroup,
    // Line & service & payment actions
    updateCartItemField,
    removeCartItem,
    addServiceLine,
    updateServiceLine,
    removeServiceLine,
    addPaymentSplit,
    updatePaymentSplit,
    removePaymentSplit,
    fillExactBalanceToFirstPayment,
    handleSubmit,
    createdSale,
    showWhatsAppModal,
    setShowWhatsAppModal,
    resetForNextSale,
    goBackToSales: () => navigate('/sales'),
    openPrintForCreated: () => {
      if (createdSale) {
        window.open(`/sales/${getEntityId(createdSale)}/print?print=true`, '_blank');
      }
    },
  };
}

export type SaleFormController = ReturnType<typeof useSaleFormController>;
