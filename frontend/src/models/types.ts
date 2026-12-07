export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'staff' | string;
  permissions: string[];
  phone?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  _id: string;
  id: string;
  name: string;
  description?: string | null;
  createdAt?: string;
}

export interface Product {
  _id: string;
  id: string;
  categoryId: Category | string | null;
  name: string;
  sku: string;
  hsnCode?: string | null;
  unit: string;
  gstRate: number;
  trackSerials: boolean;
  lowStockThreshold: number;
  purchasePrice: number;
  sellingPrice: number;
  isGstInclusive: boolean;
  wattage: number;
  stock?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Party {
  _id: string;
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  gstNumber?: string | null;
  state?: string | null;
  stateCode?: string | null;
  group?: string | null;
  creditLimit?: number | null;
  outstandingBalance: number;
  createdAt?: string;
}

export type Customer = Party;
export type Supplier = Party;

export interface ProductUnit {
  _id: string;
  id: string;
  productId: string | Product;
  serialNumber: string;
  status: 'IN_STOCK' | 'SOLD' | 'DEFECTIVE' | 'RETURNED' | 'DAMAGED' | string;
  purchasePrice?: number | null;
  purchaseInvoiceNumber?: string | null;
  supplierName?: string | null;
  warehouseId?: string | null;
  batchNumber?: string | null;
  createdAt?: string;
}

export interface InventoryRecord {
  _id: string;
  productId: {
    _id: string;
    name: string;
    sku: string;
    lowStockThreshold: number;
    trackSerials: boolean;
    categoryId: Category | null;
  };
  quantity: number;
  updatedAt: string;
}

export interface SalePayment {
  paymentMode: string;
  amount: number | string;
  referenceNumber?: string;
  emiProvider?: string;
  emiReferenceNumber?: string;
}

export interface SaleServiceLine {
  name: string;
  amount: number | string;
  gstRate: number | string;
  cgstAmount?: number;
  sgstAmount?: number;
  taxableAmount?: number;
  isGstInclusive: boolean;
}

export interface ComboGroup {
  internalId: string;
  name: string;
  totalPrice: number;
  isGstInclusive: boolean;
}

export interface Sale {
  _id: string;
  id: string;
  invoiceNumber: string;
  invoiceType: 'GST' | 'NON_GST' | 'COMPOSITION' | string;
  documentType?: string;
  customerId: Customer | null;
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxRate: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOff: number;
  grandTotal: number;
  profit?: number;
  status: string;
  placeOfSupply?: string;
  placeOfSupplyCode?: string;
  eInvoiceAckNo?: string;
  eWayBillNo?: string;
  items?: any[];
  services?: SaleServiceLine[];
  payments?: SalePayment[];
  createdAt: string;
}

export interface Quotation {
  _id: string;
  id: string;
  quotationNumber: string;
  invoiceType: 'GST' | 'NON_GST' | 'COMPOSITION' | string;
  customerId: Customer | null;
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxRate: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  grandTotal: number;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | string;
  validUntil?: string | null;
  items?: any[];
  services?: SaleServiceLine[];
  createdAt: string;
}

export interface Purchase {
  _id: string;
  id: string;
  purchaseInvoiceNumber: string;
  supplierId: Supplier | null;
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxRate: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  grandTotal: number;
  amountPaid?: number;
  paymentMode?: string;
  status: string;
  items?: any[];
  createdAt: string;
}

export interface DashboardStats {
  totalProducts: number;
  totalUnitsInStock?: number;
  totalUnitsSold?: number;
  totalInventoryValue: number;
  totalSales: number;
  totalTaxableSales: number;
  todaysSales: number;
  monthlySales?: number;
  totalCustomerOutstanding?: number;
  filteredRevenue: number;
  filteredProfit: number;
  filteredPurchases?: number;
  yoyGrowth?: number;
  chartData: any[];
  isFiltered: boolean;
  lowStockProducts: any[];
  recentSales: Sale[];
  trendingProducts: any[];
}

export interface BusinessProfile {
  id?: string;
  tenantId?: string;
  businessName: string;
  legalName?: string;
  businessType: 'RETAIL' | 'WHOLESALE' | 'BOTH' | 'SERVICE';
  businessCategory?: string;
  logoUrl?: string;
  ownerName?: string;
  phone?: string;
  alternatePhone?: string;
  email?: string;
  website?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  district?: string;
  state: string;
  stateCode: string;
  pincode?: string;
  country: string;
  gstin?: string;
  pan?: string;
  gstType: 'REGULAR' | 'COMPOSITION' | 'UNREGISTERED';
  defaultGstRate: number;
  defaultHsn?: string;
  accountHolderName?: string;
  bankName?: string;
  accountNumber?: string;
  maskedAccountNumber?: string;
  ifscCode?: string;
  bankBranch?: string;
  upiId?: string;
  qrCodeUrl?: string;
  invoicePrefix: string;
  startingNumber: number;
  termsAndConditions?: string;
  signatureUrl?: string;
  defaultPrintSize: 'A4' | '80MM' | '58MM';
  showBankDetails: boolean;
  branches?: Array<{ id: string; name: string; address?: string; phone?: string; gstin?: string }>;
  needsReverification?: boolean;
  completionPercentage?: number;
}
