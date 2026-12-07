import apiClient from '../core/api/client';

export const DocumentModel = {
  async fetchPrintableDocument(id: string, isQuotation: boolean): Promise<{ data: any; company: any }> {
    const hasToken = Boolean(localStorage.getItem('token'));
    if (hasToken) {
      const endpoint = isQuotation ? `/quotations/${id}` : `/sales/${id}`;
      try {
        const [docRes, profileRes] = await Promise.all([
          apiClient.get(endpoint),
          apiClient.get('/settings/business-profile?decrypt=true'),
        ]);
        return { data: docRes.data, company: profileRes.data };
      } catch {
        // Fall through to public document endpoint when unauthenticated or lacking private view access
      }
    }

    const publicRes = await apiClient.get(`/public/${isQuotation ? 'quotations' : 'sales'}/${id}`);
    const rawDoc = publicRes.data.sale || publicRes.data.quotation;
    return {
      data: {
        ...rawDoc,
        items: rawDoc?.items || publicRes.data.items || [],
        customerId: rawDoc?.customerId || publicRes.data.customer || null,
      },
      company: publicRes.data.company,
    };
  },

  async downloadPrintablePdf(id: string, isQuotation: boolean): Promise<Blob> {
    const hasToken = Boolean(localStorage.getItem('token'));
    if (hasToken) {
      try {
        const pdfEndpoint = isQuotation ? `/quotations/${id}/pdf` : `/sales/${id}/invoice`;
        const res = await apiClient.get(pdfEndpoint, { responseType: 'blob' });
        return new Blob([res.data], { type: 'application/pdf' });
      } catch {
        // Fall through to public PDF endpoint
      }
    }

    const publicEndpoint = isQuotation ? `/public/quotations/${id}/pdf` : `/public/sales/${id}/invoice`;
    const res = await apiClient.get(publicEndpoint, { responseType: 'blob' });
    return new Blob([res.data], { type: 'application/pdf' });
  },
};
