import apiClient from '../core/api/client';

export const ReportModel = {
  async getGstSummary(params: { startDate?: string; endDate?: string }) {
    const res = await apiClient.get('/reports/gst-summary', { params });
    return res.data;
  },

  async getProfitAndLoss(params: { startDate?: string; endDate?: string }) {
    const res = await apiClient.get('/reports/profit-and-loss', { params });
    return res.data;
  },

  async getSalesByCategory(params: { startDate?: string; endDate?: string }) {
    const res = await apiClient.get('/reports/sales-by-category', { params });
    return res.data;
  },

  async getSalesByProduct(params: { startDate?: string; endDate?: string }) {
    const res = await apiClient.get('/reports/sales-by-product', { params });
    return res.data;
  },

  async getSalesRegister(params: { startDate?: string; endDate?: string }) {
    const res = await apiClient.get('/reports/sales-register', { params });
    return res.data;
  },

  async getInventoryValuation() {
    const res = await apiClient.get('/reports/inventory-valuation');
    return res.data;
  },

  async getStockAging() {
    const res = await apiClient.get('/reports/stock-aging');
    return res.data;
  },

  async getPartyProfitability(params: { startDate?: string; endDate?: string }) {
    const res = await apiClient.get('/reports/party-profitability', { params });
    return res.data;
  },
};
