import { create } from 'zustand';
import { financialApiService } from '../services/financialApiService';

/**
 * Financial Store
 * State management for financial data using MongoDB backend
 */

interface LoadingState {
  invoices: boolean;
  payments: boolean;
  expenses: boolean;
  expenseCategories: boolean;
  subscriptions: boolean;
  services: boolean;
  reports: boolean;
  projects: boolean;
  timeEntries: boolean;
  clients: boolean;
  analytics: boolean;
  recurringInvoices: boolean;
}

interface ErrorState {
  message: string | null;
  type: 'error' | 'warning' | 'info' | null;
  timestamp: number | null;
}

interface FinancialStore {
  // Data
  invoices: any[];
  payments: any[];
  expenses: any[];
  expenseCategories: any[];
  subscriptions: any[];
  services: any[];
  projects: any[];
  timeEntries: any[];
  clients: any[];
  recurringInvoices: any[];
  recurringInvoiceStats: any | null;
  financialSummary: any | null;
  revenueMetrics: any | null;
  clientRevenueBreakdown: any[];

  // Loading states
  loading: LoadingState;

  // Error state
  error: ErrorState;

  // Selected items
  selectedInvoice: any | null;
  selectedPayment: any | null;
  selectedExpense: any | null;
  selectedProject: any | null;
  selectedClient: any | null;

  // Filters
  filters: {
    invoiceStatus: string;
    dateRange: { start: Date; end: Date } | null;
  };

  // ========== INVOICE ACTIONS ==========
  fetchInvoices: (filters?: any) => Promise<void>;
  createInvoice: (data: any) => Promise<any>;
  updateInvoice: (id: string, updates: any) => Promise<void>;
  sendInvoice: (id: string, email?: string) => Promise<void>;
  markInvoicePaid: (id: string, paymentData: any) => Promise<void>;
  sendInvoiceReminder: (id: string) => Promise<void>;
  cancelInvoice: (id: string, reason: string) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  getInvoiceStats: (startDate?: Date, endDate?: Date) => Promise<any>;
  setSelectedInvoice: (invoice: any) => void;

  // ========== PAYMENT ACTIONS ==========
  fetchPayments: (filters?: any) => Promise<void>;
  recordPayment: (data: any) => Promise<any>;
  refundPayment: (id: string, refundData: any) => Promise<void>;
  reconcilePayment: (id: string) => Promise<void>;
  getPaymentStats: (startDate?: Date, endDate?: Date) => Promise<any>;
  getCashFlow: (days?: number) => Promise<any>;

  // ========== EXPENSE ACTIONS ==========
  fetchExpenses: (filters?: any) => Promise<void>;
  fetchExpenseCategories: () => Promise<void>;
  createExpense: (data: any) => Promise<any>;
  createExpenseCategory: (data: any) => Promise<any>;
  updateExpense: (id: string, updates: any) => Promise<void>;
  approveExpense: (id: string) => Promise<void>;
  rejectExpense: (id: string, reason: string) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  getExpenseStats: (startDate?: Date, endDate?: Date) => Promise<any>;
  getPendingExpenseApprovals: () => Promise<any>;

  // ========== SUBSCRIPTION ACTIONS ==========
  fetchSubscriptions: (filters?: any) => Promise<void>;
  createSubscription: (data: any) => Promise<any>;
  updateSubscription: (id: string, updates: any) => Promise<void>;
  cancelSubscription: (id: string, reason?: string, immediate?: boolean) => Promise<void>;
  pauseSubscription: (id: string) => Promise<void>;
  resumeSubscription: (id: string) => Promise<void>;
  getSubscriptionStats: () => Promise<any>;
  getMRR: () => Promise<any>;

  // ========== SERVICE ACTIONS ==========
  fetchServices: (filters?: any) => Promise<void>;
  createService: (data: any) => Promise<any>;
  updateService: (id: string, updates: any) => Promise<void>;
  deleteService: (id: string) => Promise<void>;

  // ========== REPORT ACTIONS ==========
  getFinancialSummary: (startDate?: Date, endDate?: Date) => Promise<any>;
  getProfitLossReport: (startDate: Date, endDate: Date) => Promise<any>;
  getClientAgingReport: () => Promise<any>;
  getRevenueTrend: (year: number) => Promise<any>;
  getCashFlowReport: (startDate: Date, endDate: Date) => Promise<any>;
  getTaxSummary: (startDate: Date, endDate: Date) => Promise<any>;
  getProjectProfitability: () => Promise<any>;
  getBudgetAlerts: () => Promise<any>;

  // ========== PROJECT ACTIONS ==========
  fetchProjects: (filters?: any) => Promise<void>;
  createProject: (data: any) => Promise<any>;
  updateProject: (id: string, updates: any) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  getProjectAnalytics: (id: string) => Promise<any>;
  updateProjectStatus: (id: string, status: string, notes?: string) => Promise<void>;
  setSelectedProject: (project: any) => void;

  // ========== TIME ENTRY ACTIONS ==========
  fetchTimeEntries: (filters?: any) => Promise<void>;
  createTimeEntry: (data: any) => Promise<any>;
  updateTimeEntry: (id: string, updates: any) => Promise<void>;
  deleteTimeEntry: (id: string) => Promise<void>;
  startTimeTracking: (data: any) => Promise<any>;
  stopTimeTracking: (id: string) => Promise<any>;
  getActiveTimeSessions: () => Promise<any>;
  getBillableUnbilledEntries: (filters?: any) => Promise<any>;

  // ========== CLIENT ACTIONS ==========
  fetchClients: (filters?: any) => Promise<void>;
  createClient: (data: any) => Promise<any>;
  updateClient: (id: string, updates: any) => Promise<void>;
  selectClient: (client: any) => void;

  // ========== RECURRING INVOICE ACTIONS ==========
  fetchRecurringInvoices: (filters?: any) => Promise<void>;
  createRecurringInvoice: (data: any) => Promise<any>;
  updateRecurringInvoice: (id: string, updates: any) => Promise<void>;
  deleteRecurringInvoice: (id: string) => Promise<void>;
  pauseRecurringInvoice: (id: string, reason?: string) => Promise<void>;
  resumeRecurringInvoice: (id: string) => Promise<void>;
  generateInvoiceFromRecurring: (id: string) => Promise<any>;

  // ========== ANALYTICS ACTIONS ==========
  fetchRevenueMetrics: (params?: { start_date?: string; end_date?: string }) => Promise<void>;
  fetchClientRevenueBreakdown: () => Promise<void>;

  // ========== ERROR HANDLING ==========
  setError: (message: string, type?: 'error' | 'warning' | 'info') => void;
  clearError: () => void;

  // ========== UTILITY ACTIONS ==========
  setInvoiceStatusFilter: (status: string) => void;
  setDateRangeFilter: (range: { start: Date; end: Date } | null) => void;
  clearFilters: () => void;
  refreshAllData: () => Promise<void>;
  resetStore: () => void;
}

export const useFinancialStore = create<FinancialStore>((set, get) => ({
  // Initial state
  invoices: [],
  payments: [],
  expenses: [],
  expenseCategories: [],
  subscriptions: [],
  services: [],
  projects: [],
  timeEntries: [],
  clients: [],
  recurringInvoices: [],
  recurringInvoiceStats: null,
  financialSummary: null,
  revenueMetrics: null,
  clientRevenueBreakdown: [],

  loading: {
    invoices: false,
    payments: false,
    expenses: false,
    expenseCategories: false,
    subscriptions: false,
    services: false,
    reports: false,
    projects: false,
    timeEntries: false,
    clients: false,
    analytics: false,
    recurringInvoices: false,
  },

  error: {
    message: null,
    type: null,
    timestamp: null,
  },

  selectedInvoice: null,
  selectedPayment: null,
  selectedExpense: null,
  selectedProject: null,
  selectedClient: null,

  filters: {
    invoiceStatus: 'all',
    dateRange: null,
  },

  // ========== INVOICE ACTIONS ==========
  fetchInvoices: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, invoices: true } }));
    try {
      const data = await financialApiService.invoices.getAll(filters);
      set({ invoices: data });
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      set((state) => ({ loading: { ...state.loading, invoices: false } }));
    }
  },

  createInvoice: async (data) => {
    set((state) => ({ loading: { ...state.loading, invoices: true } }));
    try {
      const invoice = await financialApiService.invoices.create(data);
      set((state) => ({
        invoices: [invoice, ...state.invoices],
        loading: { ...state.loading, invoices: false },
      }));
      return invoice;
    } catch (error) {
      console.error('Error creating invoice:', error);
      set((state) => ({ loading: { ...state.loading, invoices: false } }));
      throw error;
    }
  },

  updateInvoice: async (id, updates) => {
    try {
      const updated = await financialApiService.invoices.update(id, updates);
      set((state) => ({
        invoices: state.invoices.map((inv) => (inv._id === id ? updated : inv)),
        selectedInvoice: state.selectedInvoice?._id === id ? updated : state.selectedInvoice,
      }));
    } catch (error) {
      console.error('Error updating invoice:', error);
      throw error;
    }
  },

  sendInvoice: async (id, email?) => {
    try {
      await financialApiService.invoices.send(id, email);
      await get().fetchInvoices();
    } catch (error) {
      console.error('Error sending invoice:', error);
      throw error;
    }
  },

  markInvoicePaid: async (id, paymentData) => {
    try {
      await financialApiService.invoices.markPaid(id, paymentData);
      await get().fetchInvoices();
      await get().fetchPayments();
    } catch (error) {
      console.error('Error marking invoice paid:', error);
      throw error;
    }
  },

  sendInvoiceReminder: async (id) => {
    try {
      await financialApiService.invoices.sendReminder(id);
    } catch (error) {
      console.error('Error sending reminder:', error);
      throw error;
    }
  },

  cancelInvoice: async (id, reason) => {
    try {
      await financialApiService.invoices.cancel(id, reason);
      await get().fetchInvoices();
    } catch (error) {
      console.error('Error cancelling invoice:', error);
      throw error;
    }
  },

  deleteInvoice: async (id) => {
    try {
      await financialApiService.invoices.delete(id);
      set((state) => ({
        invoices: state.invoices.filter((inv) => inv._id !== id),
      }));
    } catch (error) {
      console.error('Error deleting invoice:', error);
      throw error;
    }
  },

  getInvoiceStats: async (startDate?, endDate?) => {
    try {
      return await financialApiService.invoices.getStats(startDate, endDate);
    } catch (error) {
      console.error('Error getting invoice stats:', error);
      throw error;
    }
  },

  setSelectedInvoice: (invoice) => {
    set({ selectedInvoice: invoice });
  },

  // ========== PAYMENT ACTIONS ==========
  fetchPayments: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, payments: true } }));
    try {
      const data = await financialApiService.payments.getAll(filters);
      set({ payments: data });
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      set((state) => ({ loading: { ...state.loading, payments: false } }));
    }
  },

  recordPayment: async (data) => {
    set((state) => ({ loading: { ...state.loading, payments: true } }));
    try {
      const payment = await financialApiService.payments.record(data);
      set((state) => ({
        payments: [payment, ...state.payments],
        loading: { ...state.loading, payments: false },
      }));
      await get().fetchInvoices(); // Refresh invoices to show updated paid amounts
      return payment;
    } catch (error) {
      console.error('Error recording payment:', error);
      set((state) => ({ loading: { ...state.loading, payments: false } }));
      throw error;
    }
  },

  refundPayment: async (id, refundData) => {
    try {
      await financialApiService.payments.refund(id, refundData);
      await get().fetchPayments();
      await get().fetchInvoices();
    } catch (error) {
      console.error('Error refunding payment:', error);
      throw error;
    }
  },

  reconcilePayment: async (id) => {
    try {
      await financialApiService.payments.reconcile(id);
      await get().fetchPayments();
    } catch (error) {
      console.error('Error reconciling payment:', error);
      throw error;
    }
  },

  getPaymentStats: async (startDate?, endDate?) => {
    try {
      return await financialApiService.payments.getStats(startDate, endDate);
    } catch (error) {
      console.error('Error getting payment stats:', error);
      throw error;
    }
  },

  getCashFlow: async (days?) => {
    try {
      return await financialApiService.payments.getCashFlow(days);
    } catch (error) {
      console.error('Error getting cash flow:', error);
      throw error;
    }
  },

  // ========== EXPENSE ACTIONS ==========
  fetchExpenses: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, expenses: true } }));
    try {
      const data = await financialApiService.expenses.getAll(filters);
      set({ expenses: data });
    } catch (error) {
      console.error('Error fetching expenses:', error);
    } finally {
      set((state) => ({ loading: { ...state.loading, expenses: false } }));
    }
  },

  fetchExpenseCategories: async () => {
    set((state) => ({ loading: { ...state.loading, expenseCategories: true } }));
    try {
      const data = await financialApiService.expenses.getCategories();
      set({ expenseCategories: Array.isArray(data) ? data : [] });
    } catch (error: any) {
      console.error('Error fetching expense categories:', error);
      set({ expenseCategories: [] });
    } finally {
      set((state) => ({ loading: { ...state.loading, expenseCategories: false } }));
    }
  },

  createExpense: async (data) => {
    set((state) => ({ loading: { ...state.loading, expenses: true } }));
    try {
      const expense = await financialApiService.expenses.create(data);
      set((state) => ({
        expenses: [expense, ...state.expenses],
        loading: { ...state.loading, expenses: false },
      }));
      return expense;
    } catch (error) {
      console.error('Error creating expense:', error);
      set((state) => ({ loading: { ...state.loading, expenses: false } }));
      throw error;
    }
  },

  createExpenseCategory: async (data) => {
    try {
      const category = await financialApiService.expenses.createCategory(data);
      set((state) => ({
        expenseCategories: [...state.expenseCategories, category],
      }));
      return category;
    } catch (error: any) {
      console.error('Error creating expense category:', error);
      throw error;
    }
  },

  updateExpense: async (id, updates) => {
    try {
      const updated = await financialApiService.expenses.update(id, updates);
      set((state) => ({
        expenses: state.expenses.map((exp) => (exp._id === id ? updated : exp)),
      }));
    } catch (error) {
      console.error('Error updating expense:', error);
      throw error;
    }
  },

  approveExpense: async (id) => {
    try {
      await financialApiService.expenses.approve(id);
      await get().fetchExpenses();
    } catch (error) {
      console.error('Error approving expense:', error);
      throw error;
    }
  },

  rejectExpense: async (id, reason) => {
    try {
      await financialApiService.expenses.reject(id, reason);
      await get().fetchExpenses();
    } catch (error) {
      console.error('Error rejecting expense:', error);
      throw error;
    }
  },

  deleteExpense: async (id) => {
    try {
      await financialApiService.expenses.delete(id);
      set((state) => ({
        expenses: state.expenses.filter((exp) => exp._id !== id),
      }));
    } catch (error) {
      console.error('Error deleting expense:', error);
      throw error;
    }
  },

  getExpenseStats: async (startDate?, endDate?) => {
    try {
      return await financialApiService.expenses.getStats(startDate, endDate);
    } catch (error) {
      console.error('Error getting expense stats:', error);
      throw error;
    }
  },

  getPendingExpenseApprovals: async () => {
    try {
      return await financialApiService.expenses.getPendingApprovals();
    } catch (error) {
      console.error('Error getting pending approvals:', error);
      throw error;
    }
  },

  // ========== SUBSCRIPTION ACTIONS ==========
  fetchSubscriptions: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, subscriptions: true } }));
    try {
      const data = await financialApiService.subscriptions.getAll(filters);
      set({ subscriptions: data });
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
    } finally {
      set((state) => ({ loading: { ...state.loading, subscriptions: false } }));
    }
  },

  createSubscription: async (data) => {
    set((state) => ({ loading: { ...state.loading, subscriptions: true } }));
    try {
      const subscription = await financialApiService.subscriptions.create(data);
      set((state) => ({
        subscriptions: [subscription, ...state.subscriptions],
        loading: { ...state.loading, subscriptions: false },
      }));
      return subscription;
    } catch (error) {
      console.error('Error creating subscription:', error);
      set((state) => ({ loading: { ...state.loading, subscriptions: false } }));
      throw error;
    }
  },

  updateSubscription: async (id, updates) => {
    try {
      const updated = await financialApiService.subscriptions.update(id, updates);
      set((state) => ({
        subscriptions: state.subscriptions.map((sub) => (sub._id === id ? updated : sub)),
      }));
    } catch (error) {
      console.error('Error updating subscription:', error);
      throw error;
    }
  },

  cancelSubscription: async (id, reason?, immediate?) => {
    try {
      await financialApiService.subscriptions.cancel(id, reason, immediate);
      await get().fetchSubscriptions();
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      throw error;
    }
  },

  pauseSubscription: async (id) => {
    try {
      await financialApiService.subscriptions.pause(id);
      await get().fetchSubscriptions();
    } catch (error) {
      console.error('Error pausing subscription:', error);
      throw error;
    }
  },

  resumeSubscription: async (id) => {
    try {
      await financialApiService.subscriptions.resume(id);
      await get().fetchSubscriptions();
    } catch (error) {
      console.error('Error resuming subscription:', error);
      throw error;
    }
  },

  getSubscriptionStats: async () => {
    try {
      return await financialApiService.subscriptions.getStats();
    } catch (error) {
      console.error('Error getting subscription stats:', error);
      throw error;
    }
  },

  getMRR: async () => {
    try {
      return await financialApiService.subscriptions.getMRR();
    } catch (error) {
      console.error('Error getting MRR:', error);
      throw error;
    }
  },

  // ========== SERVICE ACTIONS ==========
  fetchServices: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, services: true } }));
    try {
      const data = await financialApiService.services.getAll(filters);
      set({ services: data });
    } catch (error) {
      console.error('Error fetching services:', error);
    } finally {
      set((state) => ({ loading: { ...state.loading, services: false } }));
    }
  },

  createService: async (data) => {
    try {
      const service = await financialApiService.services.create(data);
      set((state) => ({
        services: [service, ...state.services],
      }));
      return service;
    } catch (error) {
      console.error('Error creating service:', error);
      throw error;
    }
  },

  updateService: async (id, updates) => {
    try {
      const updated = await financialApiService.services.update(id, updates);
      set((state) => ({
        services: state.services.map((svc) => (svc._id === id ? updated : svc)),
      }));
    } catch (error) {
      console.error('Error updating service:', error);
      throw error;
    }
  },

  deleteService: async (id) => {
    try {
      await financialApiService.services.delete(id);
      set((state) => ({
        services: state.services.filter((svc) => svc._id !== id),
      }));
    } catch (error) {
      console.error('Error deleting service:', error);
      throw error;
    }
  },

  // ========== REPORT ACTIONS ==========
  getFinancialSummary: async (startDate?, endDate?) => {
    set((state) => ({ loading: { ...state.loading, reports: true } }));
    try {
      const summary = await financialApiService.reports.getSummary(startDate, endDate);
      set({
        financialSummary: summary,
        loading: { ...get().loading, reports: false }
      });
      return summary;
    } catch (error) {
      console.error('Error getting financial summary:', error);
      set((state) => ({ loading: { ...state.loading, reports: false } }));
      throw error;
    }
  },

  getProfitLossReport: async (startDate, endDate) => {
    try {
      return await financialApiService.reports.getProfitLoss(startDate, endDate);
    } catch (error) {
      console.error('Error getting P&L report:', error);
      throw error;
    }
  },

  getClientAgingReport: async () => {
    try {
      return await financialApiService.reports.getClientAging();
    } catch (error) {
      console.error('Error getting aging report:', error);
      throw error;
    }
  },

  getRevenueTrend: async (year) => {
    try {
      return await financialApiService.reports.getRevenueTrend(year);
    } catch (error) {
      console.error('Error getting revenue trend:', error);
      throw error;
    }
  },

  getCashFlowReport: async (startDate, endDate) => {
    try {
      return await financialApiService.reports.getCashFlow(startDate, endDate);
    } catch (error) {
      console.error('Error getting cash flow report:', error);
      throw error;
    }
  },

  getTaxSummary: async (startDate, endDate) => {
    try {
      return await financialApiService.reports.getTaxSummary(startDate, endDate);
    } catch (error) {
      console.error('Error getting tax summary:', error);
      throw error;
    }
  },

  getProjectProfitability: async () => {
    try {
      return await financialApiService.reports.getProjectProfitability();
    } catch (error) {
      console.error('Error getting project profitability:', error);
      throw error;
    }
  },

  getBudgetAlerts: async () => {
    try {
      return await financialApiService.reports.getBudgetAlerts();
    } catch (error) {
      console.error('Error getting budget alerts:', error);
      throw error;
    }
  },

  // ========== PROJECT ACTIONS ==========
  fetchProjects: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, projects: true } }));
    try {
      const data = await financialApiService.projects.getAll(filters);
      set({ projects: Array.isArray(data) ? data : [] });
    } catch (error: any) {
      console.error('Error fetching projects:', error);
      get().setError(error.message || 'Failed to fetch projects');
      set({ projects: [] });
    } finally {
      set((state) => ({ loading: { ...state.loading, projects: false } }));
    }
  },

  createProject: async (data) => {
    set((state) => ({ loading: { ...state.loading, projects: true } }));
    try {
      const project = await financialApiService.projects.create(data);
      set((state) => ({
        projects: [project, ...state.projects],
        loading: { ...state.loading, projects: false },
      }));
      return project;
    } catch (error: any) {
      console.error('Error creating project:', error);
      set((state) => ({ loading: { ...state.loading, projects: false } }));
      get().setError(error.message || 'Failed to create project');
      throw error;
    }
  },

  updateProject: async (id, updates) => {
    try {
      const updated = await financialApiService.projects.update(id, updates);
      set((state) => ({
        projects: state.projects.map((p) => (p._id === id || p.id === id ? updated : p)),
        selectedProject: (state.selectedProject?._id === id || state.selectedProject?.id === id) ? updated : state.selectedProject,
      }));
    } catch (error: any) {
      console.error('Error updating project:', error);
      get().setError(error.message || 'Failed to update project');
      throw error;
    }
  },

  deleteProject: async (id) => {
    try {
      await financialApiService.projects.delete(id);
      set((state) => ({
        projects: state.projects.filter((p) => p._id !== id && p.id !== id),
      }));
    } catch (error: any) {
      console.error('Error deleting project:', error);
      get().setError(error.message || 'Failed to delete project');
      throw error;
    }
  },

  getProjectAnalytics: async (id) => {
    try {
      return await financialApiService.projects.getAnalytics(id);
    } catch (error: any) {
      console.error('Error getting project analytics:', error);
      get().setError(error.message || 'Failed to get project analytics');
      throw error;
    }
  },

  updateProjectStatus: async (id, status, notes?) => {
    try {
      await financialApiService.projects.updateStatus(id, status, notes);
      await get().fetchProjects();
    } catch (error: any) {
      console.error('Error updating project status:', error);
      get().setError(error.message || 'Failed to update project status');
      throw error;
    }
  },

  setSelectedProject: (project) => {
    set({ selectedProject: project });
  },

  // ========== TIME ENTRY ACTIONS ==========
  fetchTimeEntries: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, timeEntries: true } }));
    try {
      const data = await financialApiService.timeEntries.getAll(filters);
      set({ timeEntries: Array.isArray(data) ? data : [] });
    } catch (error: any) {
      console.error('Error fetching time entries:', error);
      get().setError(error.message || 'Failed to fetch time entries');
      set({ timeEntries: [] });
    } finally {
      set((state) => ({ loading: { ...state.loading, timeEntries: false } }));
    }
  },

  createTimeEntry: async (data) => {
    set((state) => ({ loading: { ...state.loading, timeEntries: true } }));
    try {
      const entry = await financialApiService.timeEntries.create(data);
      set((state) => ({
        timeEntries: [entry, ...state.timeEntries],
        loading: { ...state.loading, timeEntries: false },
      }));
      return entry;
    } catch (error: any) {
      console.error('Error creating time entry:', error);
      set((state) => ({ loading: { ...state.loading, timeEntries: false } }));
      get().setError(error.message || 'Failed to create time entry');
      throw error;
    }
  },

  updateTimeEntry: async (id, updates) => {
    try {
      const updated = await financialApiService.timeEntries.update(id, updates);
      set((state) => ({
        timeEntries: state.timeEntries.map((e) => (e._id === id || e.id === id ? updated : e)),
      }));
    } catch (error: any) {
      console.error('Error updating time entry:', error);
      get().setError(error.message || 'Failed to update time entry');
      throw error;
    }
  },

  deleteTimeEntry: async (id) => {
    try {
      await financialApiService.timeEntries.delete(id);
      set((state) => ({
        timeEntries: state.timeEntries.filter((e) => e._id !== id && e.id !== id),
      }));
    } catch (error: any) {
      console.error('Error deleting time entry:', error);
      get().setError(error.message || 'Failed to delete time entry');
      throw error;
    }
  },

  startTimeTracking: async (data) => {
    try {
      const session = await financialApiService.timeEntries.start(data);
      return session;
    } catch (error: any) {
      console.error('Error starting time tracking:', error);
      get().setError(error.message || 'Failed to start time tracking');
      throw error;
    }
  },

  stopTimeTracking: async (id) => {
    try {
      const entry = await financialApiService.timeEntries.stop(id);
      await get().fetchTimeEntries();
      return entry;
    } catch (error: any) {
      console.error('Error stopping time tracking:', error);
      get().setError(error.message || 'Failed to stop time tracking');
      throw error;
    }
  },

  getActiveTimeSessions: async () => {
    try {
      return await financialApiService.timeEntries.getActive();
    } catch (error: any) {
      console.error('Error getting active sessions:', error);
      return [];
    }
  },

  getBillableUnbilledEntries: async (filters?) => {
    try {
      return await financialApiService.timeEntries.getBillableUnbilled(filters);
    } catch (error: any) {
      console.error('Error getting billable entries:', error);
      get().setError(error.message || 'Failed to get billable entries');
      throw error;
    }
  },

  // ========== CLIENT ACTIONS ==========
  fetchClients: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, clients: true } }));
    try {
      const data = await financialApiService.clients.getAll(filters);
      set({ clients: Array.isArray(data) ? data : [] });
    } catch (error: any) {
      console.error('Error fetching clients:', error);
      get().setError(error.message || 'Failed to fetch clients');
      set({ clients: [] });
    } finally {
      set((state) => ({ loading: { ...state.loading, clients: false } }));
    }
  },

  createClient: async (data) => {
    set((state) => ({ loading: { ...state.loading, clients: true } }));
    try {
      const client = await financialApiService.clients.create(data);
      set((state) => ({
        clients: [client, ...state.clients],
        loading: { ...state.loading, clients: false },
      }));
      return client;
    } catch (error: any) {
      console.error('Error creating client:', error);
      set((state) => ({ loading: { ...state.loading, clients: false } }));
      get().setError(error.message || 'Failed to create client');
      throw error;
    }
  },

  updateClient: async (id, updates) => {
    try {
      const updated = await financialApiService.clients.update(id, updates);
      set((state) => ({
        clients: state.clients.map((c) => (c._id === id || c.id === id ? updated : c)),
      }));
    } catch (error: any) {
      console.error('Error updating client:', error);
      get().setError(error.message || 'Failed to update client');
      throw error;
    }
  },

  selectClient: (client) => {
    set({ selectedClient: client });
  },

  // ========== RECURRING INVOICE ACTIONS ==========
  fetchRecurringInvoices: async (filters?) => {
    set((state) => ({ loading: { ...state.loading, recurringInvoices: true } }));
    try {
      const response = await financialApiService.recurringInvoices.getAll(filters);
      // Response includes both data and stats
      set({
        recurringInvoices: Array.isArray(response) ? response : (response?.data || response || []),
        recurringInvoiceStats: response?.stats || null,
      });
    } catch (error: any) {
      console.error('Error fetching recurring invoices:', error);
      get().setError(error.message || 'Failed to fetch recurring invoices');
      set({ recurringInvoices: [] });
    } finally {
      set((state) => ({ loading: { ...state.loading, recurringInvoices: false } }));
    }
  },

  createRecurringInvoice: async (data) => {
    set((state) => ({ loading: { ...state.loading, recurringInvoices: true } }));
    try {
      const recurring = await financialApiService.recurringInvoices.create(data);
      set((state) => ({
        recurringInvoices: [recurring, ...state.recurringInvoices],
        loading: { ...state.loading, recurringInvoices: false },
      }));
      return recurring;
    } catch (error: any) {
      console.error('Error creating recurring invoice:', error);
      set((state) => ({ loading: { ...state.loading, recurringInvoices: false } }));
      get().setError(error.message || 'Failed to create recurring invoice');
      throw error;
    }
  },

  updateRecurringInvoice: async (id, updates) => {
    try {
      const updated = await financialApiService.recurringInvoices.update(id, updates);
      set((state) => ({
        recurringInvoices: state.recurringInvoices.map((r) => (r._id === id || r.id === id ? updated : r)),
      }));
    } catch (error: any) {
      console.error('Error updating recurring invoice:', error);
      get().setError(error.message || 'Failed to update recurring invoice');
      throw error;
    }
  },

  deleteRecurringInvoice: async (id) => {
    try {
      await financialApiService.recurringInvoices.delete(id);
      set((state) => ({
        recurringInvoices: state.recurringInvoices.filter((r) => r._id !== id && r.id !== id),
      }));
    } catch (error: any) {
      console.error('Error deleting recurring invoice:', error);
      get().setError(error.message || 'Failed to delete recurring invoice');
      throw error;
    }
  },

  pauseRecurringInvoice: async (id, reason?) => {
    try {
      await financialApiService.recurringInvoices.pause(id, reason);
      await get().fetchRecurringInvoices();
    } catch (error: any) {
      console.error('Error pausing recurring invoice:', error);
      get().setError(error.message || 'Failed to pause recurring invoice');
      throw error;
    }
  },

  resumeRecurringInvoice: async (id) => {
    try {
      await financialApiService.recurringInvoices.resume(id);
      await get().fetchRecurringInvoices();
    } catch (error: any) {
      console.error('Error resuming recurring invoice:', error);
      get().setError(error.message || 'Failed to resume recurring invoice');
      throw error;
    }
  },

  generateInvoiceFromRecurring: async (id) => {
    try {
      const result = await financialApiService.recurringInvoices.generateInvoice(id);
      // Refresh both recurring invoices and regular invoices
      await get().fetchRecurringInvoices();
      await get().fetchInvoices();
      return result;
    } catch (error: any) {
      console.error('Error generating invoice:', error);
      get().setError(error.message || 'Failed to generate invoice');
      throw error;
    }
  },

  // ========== ANALYTICS ACTIONS ==========
  fetchRevenueMetrics: async (params) => {
    set((state) => ({ loading: { ...state.loading, analytics: true } }));
    try {
      const data = await financialApiService.reports.getProfitLoss(
        params?.start_date ? new Date(params.start_date) : undefined,
        params?.end_date ? new Date(params.end_date) : undefined
      );
      set({ revenueMetrics: data });
    } catch (error: any) {
      console.error('Error fetching revenue metrics:', error);
      // Set default metrics on error
      set({
        revenueMetrics: {
          total_revenue: 0,
          monthly_recurring_revenue: 0,
          average_revenue_per_client: 0,
          overdue_amount: 0,
          growth_rate: 0,
        },
      });
    } finally {
      set((state) => ({ loading: { ...state.loading, analytics: false } }));
    }
  },

  fetchClientRevenueBreakdown: async () => {
    set((state) => ({ loading: { ...state.loading, analytics: true } }));
    try {
      // Use client revenue breakdown or get top clients
      const clients = get().clients;
      const invoices = get().invoices;

      // Calculate revenue per client from invoices
      const clientRevenue = clients.map(client => {
        const clientInvoices = invoices.filter(inv =>
          inv.client_id === (client.id || client._id) && inv.status === 'paid'
        );
        const totalRevenue = clientInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
        return {
          client_id: client.id || client._id,
          client_name: client.name,
          total_revenue: totalRevenue,
          invoice_count: clientInvoices.length,
        };
      }).sort((a, b) => b.total_revenue - a.total_revenue);

      set({ clientRevenueBreakdown: clientRevenue });
    } catch (error: any) {
      console.error('Error fetching client revenue breakdown:', error);
      set({ clientRevenueBreakdown: [] });
    } finally {
      set((state) => ({ loading: { ...state.loading, analytics: false } }));
    }
  },

  // ========== ERROR HANDLING ==========
  setError: (message, type = 'error') => {
    set({
      error: {
        message,
        type,
        timestamp: Date.now(),
      },
    });
  },

  clearError: () => {
    set({
      error: {
        message: null,
        type: null,
        timestamp: null,
      },
    });
  },

  // ========== UTILITY ACTIONS ==========
  setInvoiceStatusFilter: (status) => {
    set((state) => ({
      filters: { ...state.filters, invoiceStatus: status },
    }));
  },

  setDateRangeFilter: (range) => {
    set((state) => ({
      filters: { ...state.filters, dateRange: range },
    }));
  },

  clearFilters: () => {
    set({
      filters: {
        invoiceStatus: 'all',
        dateRange: null,
      },
    });
  },

  refreshAllData: async () => {
    await Promise.all([
      get().fetchInvoices(),
      get().fetchPayments(),
      get().fetchExpenses(),
      get().fetchSubscriptions(),
      get().fetchServices(),
      get().fetchProjects(),
      get().fetchTimeEntries(),
      get().fetchClients(),
      get().fetchRecurringInvoices(),
      get().getFinancialSummary(),
    ]);
  },

  resetStore: () => {
    set({
      invoices: [],
      payments: [],
      expenses: [],
      expenseCategories: [],
      subscriptions: [],
      services: [],
      projects: [],
      timeEntries: [],
      clients: [],
      recurringInvoices: [],
      recurringInvoiceStats: null,
      financialSummary: null,
      revenueMetrics: null,
      clientRevenueBreakdown: [],
      selectedInvoice: null,
      selectedPayment: null,
      selectedExpense: null,
      selectedProject: null,
      selectedClient: null,
      error: {
        message: null,
        type: null,
        timestamp: null,
      },
      filters: {
        invoiceStatus: 'all',
        dateRange: null,
      },
    });
  },
}));

export default useFinancialStore;
