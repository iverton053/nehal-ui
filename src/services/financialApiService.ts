/**
 * Financial API Service
 * Connects frontend to MongoDB backend financial APIs
 */

import { getAuthToken, getAuthHeaders, setAuthToken, clearAuthToken } from '../utils/authStorage';

// Use relative URL to go through Vite proxy (avoids CORS issues)
const API_BASE = '/api';

// Helper function for API requests
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  // Get token from centralized auth utility
  const token = getAuthToken();

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'API request failed');
  }

  return data.data;
}

// ==================== INVOICES ====================

export const invoiceApi = {
  getAll: async (filters?: {
    status?: string;
    client_id?: string;
    start_date?: Date;
    end_date?: Date;
  }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.client_id) params.append('client_id', filters.client_id);
    if (filters?.start_date) params.append('start_date', filters.start_date.toISOString());
    if (filters?.end_date) params.append('end_date', filters.end_date.toISOString());

    return apiRequest(`/invoices?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/invoices/${id}`);
  },

  create: async (invoiceData: any) => {
    return apiRequest('/invoices', {
      method: 'POST',
      body: JSON.stringify(invoiceData),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/invoices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  send: async (id: string, email?: string) => {
    return apiRequest(`/invoices/${id}/send`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  markPaid: async (id: string, paymentData: any) => {
    return apiRequest(`/invoices/${id}/mark-paid`, {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  },

  sendReminder: async (id: string) => {
    return apiRequest(`/invoices/${id}/reminder`, {
      method: 'POST',
    });
  },

  cancel: async (id: string, reason: string) => {
    return apiRequest(`/invoices/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  delete: async (id: string) => {
    return apiRequest(`/invoices/${id}`, {
      method: 'DELETE',
    });
  },

  downloadPDF: async (id: string) => {
    const token = getAuthToken();
    const response = await fetch(`/api/invoices/${id}/pdf`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });
    if (!response.ok) throw new Error('Failed to download PDF');
    const blob = await response.blob();
    return blob;
  },

  getStats: async (startDate?: Date, endDate?: Date) => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate.toISOString());
    if (endDate) params.append('end_date', endDate.toISOString());

    return apiRequest(`/invoices/stats?${params}`);
  },

  getOverdue: async () => {
    return apiRequest('/invoices/overdue');
  },

  getRevenue: async (year: number) => {
    return apiRequest(`/invoices/revenue/${year}`);
  },
};

// ==================== PAYMENTS ====================

export const paymentApi = {
  getAll: async (filters?: {
    invoice_id?: string;
    client_id?: string;
    status?: string;
    start_date?: Date;
    end_date?: Date;
  }) => {
    const params = new URLSearchParams();
    if (filters?.invoice_id) params.append('invoice_id', filters.invoice_id);
    if (filters?.client_id) params.append('client_id', filters.client_id);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.start_date) params.append('start_date', filters.start_date.toISOString());
    if (filters?.end_date) params.append('end_date', filters.end_date.toISOString());

    return apiRequest(`/payments?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/payments/${id}`);
  },

  record: async (paymentData: any) => {
    return apiRequest('/payments', {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  },

  refund: async (id: string, refundData: { amount?: number; reason?: string }) => {
    return apiRequest(`/payments/${id}/refund`, {
      method: 'POST',
      body: JSON.stringify(refundData),
    });
  },

  reconcile: async (id: string) => {
    return apiRequest(`/payments/${id}/reconcile`, {
      method: 'POST',
    });
  },

  getStats: async (startDate?: Date, endDate?: Date) => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate.toISOString());
    if (endDate) params.append('end_date', endDate.toISOString());

    return apiRequest(`/payments/stats?${params}`);
  },

  getCashFlow: async (days: number = 30) => {
    return apiRequest(`/payments/cash-flow?days=${days}`);
  },

  getUnreconciled: async () => {
    return apiRequest('/payments/unreconciled');
  },

  getByClient: async (clientId: string, startDate?: Date, endDate?: Date) => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate.toISOString());
    if (endDate) params.append('end_date', endDate.toISOString());

    return apiRequest(`/payments/client/${clientId}?${params}`);
  },
};

// ==================== EXPENSES ====================

export const expenseApi = {
  getAll: async (filters?: {
    category_id?: string;
    project_id?: string;
    approved?: boolean;
    start_date?: Date;
    end_date?: Date;
  }) => {
    const params = new URLSearchParams();
    if (filters?.category_id) params.append('category_id', filters.category_id);
    if (filters?.project_id) params.append('project_id', filters.project_id);
    if (filters?.approved !== undefined) params.append('approved', String(filters.approved));
    if (filters?.start_date) params.append('start_date', filters.start_date.toISOString());
    if (filters?.end_date) params.append('end_date', filters.end_date.toISOString());

    return apiRequest(`/expenses?${params}`);
  },

  getCategories: async () => {
    return apiRequest('/expenses/categories');
  },

  createCategory: async (data: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
    tax_deductible?: boolean;
    budget_limit?: number;
  }) => {
    return apiRequest('/expenses/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getById: async (id: string) => {
    return apiRequest(`/expenses/${id}`);
  },

  create: async (expenseData: any) => {
    return apiRequest('/expenses', {
      method: 'POST',
      body: JSON.stringify(expenseData),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  approve: async (id: string) => {
    return apiRequest(`/expenses/${id}/approve`, {
      method: 'POST',
    });
  },

  reject: async (id: string, reason: string) => {
    return apiRequest(`/expenses/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  delete: async (id: string) => {
    return apiRequest(`/expenses/${id}`, {
      method: 'DELETE',
    });
  },

  getStats: async (startDate?: Date, endDate?: Date) => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate.toISOString());
    if (endDate) params.append('end_date', endDate.toISOString());

    return apiRequest(`/expenses/stats?${params}`);
  },

  getByCategory: async (startDate: Date, endDate: Date) => {
    const params = new URLSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });

    return apiRequest(`/expenses/by-category?${params}`);
  },

  getPendingApprovals: async () => {
    return apiRequest('/expenses/pending-approvals');
  },

  getBillableUnbilled: async (projectId?: string, clientId?: string) => {
    const params = new URLSearchParams();
    if (projectId) params.append('project_id', projectId);
    if (clientId) params.append('client_id', clientId);

    return apiRequest(`/expenses/billable-unbilled?${params}`);
  },
};

// ==================== SUBSCRIPTIONS ====================

export const subscriptionApi = {
  getAll: async (filters?: {
    client_id?: string;
    service_id?: string;
    status?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.client_id) params.append('client_id', filters.client_id);
    if (filters?.service_id) params.append('service_id', filters.service_id);
    if (filters?.status) params.append('status', filters.status);

    return apiRequest(`/subscriptions?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/subscriptions/${id}`);
  },

  create: async (subscriptionData: any) => {
    return apiRequest('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(subscriptionData),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/subscriptions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  cancel: async (id: string, reason?: string, immediate?: boolean) => {
    return apiRequest(`/subscriptions/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason, immediate }),
    });
  },

  pause: async (id: string) => {
    return apiRequest(`/subscriptions/${id}/pause`, {
      method: 'POST',
    });
  },

  resume: async (id: string) => {
    return apiRequest(`/subscriptions/${id}/resume`, {
      method: 'POST',
    });
  },

  processBilling: async (id: string, success: boolean, paymentAmount?: number) => {
    return apiRequest(`/subscriptions/${id}/process-billing`, {
      method: 'POST',
      body: JSON.stringify({ success, payment_amount: paymentAmount }),
    });
  },

  getStats: async () => {
    return apiRequest('/subscriptions/stats');
  },

  getMRR: async () => {
    return apiRequest('/subscriptions/mrr');
  },

  getMRRBreakdown: async () => {
    return apiRequest('/subscriptions/mrr-breakdown');
  },

  getDueForBilling: async () => {
    return apiRequest('/subscriptions/due-for-billing');
  },

  getExpiringSoon: async (days: number = 30) => {
    return apiRequest(`/subscriptions/expiring-soon?days=${days}`);
  },

  getFailedPayments: async () => {
    return apiRequest('/subscriptions/failed-payments');
  },
};

// ==================== SERVICES ====================

export const serviceApi = {
  getAll: async (filters?: {
    category?: string;
    status?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.status) params.append('status', filters.status);

    return apiRequest(`/services?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/services/${id}`);
  },

  create: async (serviceData: any) => {
    return apiRequest('/services', {
      method: 'POST',
      body: JSON.stringify(serviceData),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  delete: async (id: string) => {
    return apiRequest(`/services/${id}`, {
      method: 'DELETE',
    });
  },

  getPopular: async (limit: number = 5) => {
    return apiRequest(`/services/popular?limit=${limit}`);
  },

  getRevenueByCategory: async () => {
    return apiRequest('/services/revenue-by-category');
  },

  initializeDefaults: async () => {
    return apiRequest('/services/initialize-defaults', {
      method: 'POST',
    });
  },
};

// ==================== FINANCIAL REPORTS ====================

export const financialReportApi = {
  getSummary: async (startDate?: Date, endDate?: Date) => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate.toISOString());
    if (endDate) params.append('end_date', endDate.toISOString());

    return apiRequest(`/financial/summary?${params}`);
  },

  getProfitLoss: async (startDate: Date, endDate: Date) => {
    const params = new URLSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });

    return apiRequest(`/financial/profit-loss?${params}`);
  },

  getClientAging: async () => {
    return apiRequest('/financial/client-aging');
  },

  getRevenueTrend: async (year: number) => {
    return apiRequest(`/financial/revenue-trend/${year}`);
  },

  getCashFlow: async (startDate: Date, endDate: Date) => {
    const params = new URLSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });

    return apiRequest(`/financial/cash-flow?${params}`);
  },

  getTaxSummary: async (startDate: Date, endDate: Date) => {
    const params = new URLSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });

    return apiRequest(`/financial/tax-summary?${params}`);
  },

  getProjectProfitability: async () => {
    return apiRequest('/financial/projects/profitability');
  },

  getUnderperformingProjects: async (marginThreshold: number = 20) => {
    return apiRequest(`/financial/projects/underperforming?margin_threshold=${marginThreshold}`);
  },

  getBudgetAlerts: async () => {
    return apiRequest('/financial/projects/budget-alerts');
  },

  getReportData: async (startDate: Date, endDate: Date) => {
    const params = new URLSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });

    return apiRequest(`/financial/reports/data?${params}`);
  },
};

// ==================== PROJECTS ====================

export const projectApi = {
  getAll: async (filters?: {
    client_id?: string;
    status?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.client_id) params.append('client_id', filters.client_id);
    if (filters?.status) params.append('status', filters.status);

    return apiRequest(`/projects?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/projects/${id}`);
  },

  create: async (projectData: any) => {
    return apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  delete: async (id: string) => {
    return apiRequest(`/projects/${id}`, {
      method: 'DELETE',
    });
  },

  getAnalytics: async (id: string) => {
    return apiRequest(`/projects/${id}/analytics`);
  },

  updateStatus: async (id: string, status: string, notes?: string) => {
    return apiRequest(`/projects/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
  },
};

// ==================== TIME ENTRIES ====================

export const timeEntryApi = {
  getAll: async (filters?: {
    project_id?: string;
    user_id?: string;
    billable?: boolean;
    start_date?: Date;
    end_date?: Date;
  }) => {
    const params = new URLSearchParams();
    if (filters?.project_id) params.append('project_id', filters.project_id);
    if (filters?.user_id) params.append('user_id', filters.user_id);
    if (filters?.billable !== undefined) params.append('billable', String(filters.billable));
    if (filters?.start_date) params.append('start_date', filters.start_date.toISOString());
    if (filters?.end_date) params.append('end_date', filters.end_date.toISOString());

    return apiRequest(`/time-tracking?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/time-tracking/${id}`);
  },

  create: async (entryData: any) => {
    return apiRequest('/time-tracking', {
      method: 'POST',
      body: JSON.stringify(entryData),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/time-tracking/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  delete: async (id: string) => {
    return apiRequest(`/time-tracking/${id}`, {
      method: 'DELETE',
    });
  },

  start: async (sessionData: any) => {
    return apiRequest('/time-tracking/start', {
      method: 'POST',
      body: JSON.stringify(sessionData),
    });
  },

  stop: async (id: string) => {
    return apiRequest(`/time-tracking/${id}/stop`, {
      method: 'POST',
    });
  },

  getActive: async () => {
    return apiRequest('/time-tracking/active');
  },

  getBillableUnbilled: async (filters?: { project_id?: string; client_id?: string }) => {
    const params = new URLSearchParams();
    if (filters?.project_id) params.append('project_id', filters.project_id);
    if (filters?.client_id) params.append('client_id', filters.client_id);

    return apiRequest(`/time-tracking/billable-unbilled?${params}`);
  },

  bulkUpdateStatus: async (ids: string[], status: string) => {
    return apiRequest('/time-tracking/bulk-status', {
      method: 'PATCH',
      body: JSON.stringify({ ids, status }),
    });
  },
};

// ==================== RECURRING INVOICES ====================

export const recurringInvoiceApi = {
  getAll: async (filters?: {
    status?: 'active' | 'paused' | 'all';
    clientId?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.clientId) params.append('clientId', filters.clientId);

    return apiRequest(`/recurring-invoices?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/recurring-invoices/${id}`);
  },

  create: async (data: any) => {
    return apiRequest('/recurring-invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/recurring-invoices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  delete: async (id: string) => {
    return apiRequest(`/recurring-invoices/${id}`, {
      method: 'DELETE',
    });
  },

  pause: async (id: string, reason?: string) => {
    return apiRequest(`/recurring-invoices/${id}/pause`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
  },

  resume: async (id: string) => {
    return apiRequest(`/recurring-invoices/${id}/resume`, {
      method: 'PATCH',
    });
  },

  generateInvoice: async (id: string) => {
    return apiRequest(`/recurring-invoices/${id}/generate`, {
      method: 'POST',
    });
  },
};

// ==================== CLIENTS (Financial) ====================

export const financialClientApi = {
  getAll: async (filters?: {
    status?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);

    return apiRequest(`/financial/clients?${params}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/financial/clients/${id}`);
  },

  create: async (clientData: any) => {
    return apiRequest('/financial/clients', {
      method: 'POST',
      body: JSON.stringify(clientData),
    });
  },

  update: async (id: string, updates: any) => {
    return apiRequest(`/financial/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },
};

// Consolidated export
export const financialApiService = {
  invoices: invoiceApi,
  payments: paymentApi,
  expenses: expenseApi,
  subscriptions: subscriptionApi,
  services: serviceApi,
  reports: financialReportApi,
  projects: projectApi,
  timeEntries: timeEntryApi,
  clients: financialClientApi,
  recurringInvoices: recurringInvoiceApi,
};

export default financialApiService;
