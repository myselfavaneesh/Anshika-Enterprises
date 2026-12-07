import { useCallback, useEffect, useRef, useState } from 'react';
import Papa from 'papaparse';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../core/api/client';
import { ReportModel } from '../models';

export function useReportsController() {
  const { canViewProfit } = useAuth();
  const [activeTab, setActiveTab] = useState(canViewProfit ? 'financials' : 'sales');

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  const [pnl, setPnl] = useState<any>(null);
  const [gstSummary, setGstSummary] = useState<any>(null);
  const [salesByProduct, setSalesByProduct] = useState<any[]>([]);
  const [salesByCategory, setSalesByCategory] = useState<any[]>([]);
  const [salesRegister, setSalesRegister] = useState<any[]>([]);
  const [valuation, setValuation] = useState<any>(null);
  const [aging, setAging] = useState<any>(null);
  const [partyProfitability, setPartyProfitability] = useState<any[]>([]);

  const loadedTabKeysRef = useRef<Record<string, string>>({});

  useEffect(() => {
    if (!canViewProfit && ['financials', 'valuation', 'profitability'].includes(activeTab)) {
      setActiveTab('sales');
    }
  }, [canViewProfit, activeTab]);

  const fetchActiveTabReports = useCallback(
    async (forceRefresh = false) => {
      const isDateIndependent = activeTab === 'valuation' || activeTab === 'aging';
      const cacheKey = isDateIndependent ? 'STATIC' : `${startDate}|${endDate}`;

      if (!forceRefresh && loadedTabKeysRef.current[activeTab] === cacheKey) {
        return;
      }

      setLoading(true);
      try {
        const range = { startDate, endDate };

        if (activeTab === 'financials' && canViewProfit) {
          const [pnlRes, gstRes] = await Promise.all([
            ReportModel.getProfitAndLoss(range),
            ReportModel.getGstSummary(range),
          ]);
          setPnl(pnlRes);
          setGstSummary(gstRes);
        } else if (activeTab === 'sales') {
          const [prodRes, catRes] = await Promise.all([
            ReportModel.getSalesByProduct(range),
            ReportModel.getSalesByCategory(range),
          ]);
          setSalesByProduct(Array.isArray(prodRes) ? prodRes : []);
          setSalesByCategory(Array.isArray(catRes) ? catRes : []);
        } else if (activeTab === 'register') {
          const regRes = await ReportModel.getSalesRegister(range);
          setSalesRegister(Array.isArray(regRes) ? regRes : []);
        } else if (activeTab === 'valuation' && canViewProfit) {
          const valRes = await ReportModel.getInventoryValuation();
          setValuation(valRes);
        } else if (activeTab === 'aging') {
          const ageRes = await ReportModel.getStockAging();
          setAging(ageRes);
        } else if (activeTab === 'profitability' && canViewProfit) {
          const partyRes = await ReportModel.getPartyProfitability(range);
          setPartyProfitability(Array.isArray(partyRes) ? partyRes : []);
        }

        loadedTabKeysRef.current[activeTab] = cacheKey;
      } catch (error) {
        toast.error(extractApiError(error, 'Failed to generate reports'));
      } finally {
        setLoading(false);
      }
    },
    [activeTab, startDate, endDate, canViewProfit]
  );

  useEffect(() => {
    fetchActiveTabReports(false);
  }, [fetchActiveTabReports]);

  const fetchAllReports = useCallback(() => fetchActiveTabReports(true), [fetchActiveTabReports]);

  const exportCSV = (rows: any[], filenamePrefix: string) => {
    if (!rows || rows.length === 0) {
      toast.error('No data available to export');
      return;
    }
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenamePrefix}_${startDate}_to_${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportProductSales = () => {
    exportCSV(
      salesByProduct.map((p) => ({
        Product: p.name,
        SKU: p.sku,
        Quantity: p.quantity,
        Revenue: Number(p.revenue || 0).toFixed(2),
      })),
      'Product_Sales'
    );
  };

  const handleExportSalesRegister = () => {
    exportCSV(
      salesRegister.map((s) => ({
        Date: s.date,
        InvoiceNo: s.invoiceNumber,
        Customer: s.customerName,
        GSTIN: s.gstin || '',
        Taxable: Number(s.taxableAmount || 0).toFixed(2),
        CGST: Number(s.cgst || 0).toFixed(2),
        SGST: Number(s.sgst || 0).toFixed(2),
        IGST: Number(s.igst || 0).toFixed(2),
        GrandTotal: Number(s.grandTotal || 0).toFixed(2),
      })),
      'Sales_Register'
    );
  };

  return {
    canViewProfit,
    activeTab,
    setActiveTab,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    loading,
    pnl,
    gstSummary,
    salesByProduct,
    salesByCategory,
    salesRegister,
    valuation,
    aging,
    partyProfitability,
    fetchAllReports,
    exportCSV,
    handleExportProductSales,
    handleExportSalesRegister,
  };
}
