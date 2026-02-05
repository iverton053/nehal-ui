/**
 * @deprecated This service is DEPRECATED. Use financialStoreNew.ts instead.
 *
 * WARNING: This service uses MOCK DATA FALLBACKS when API calls fail.
 * This means users may see fake data without realizing it.
 *
 * Migration Guide:
 * - Import { useFinancialStore } from '../stores/financialStoreNew'
 * - Use the store's actions for CRUD operations
 * - The new store shows real errors via toast notifications
 *
 * MIGRATION COMPLETE - All components now use the new store:
 * - InvoiceManagement.tsx
 * - ProjectManagement.tsx
 * - TimeTracking.tsx
 * - RevenueAnalytics.tsx
 * - PaymentTracking.tsx
 * - FinancialSummaryCards.tsx
 * - SubscriptionManagement.tsx
 * - ClientManagement.tsx
 *
 * This file is kept for reference only and should not be used.
 */
import axios from 'axios';
import { customAuthService } from './customAuth';
import type {
  Client,
  Service,
  Invoice,
  Payment,
  Subscription,
  RevenueMetrics,
  ClientRevenueBreakdown,
  FinancialSummary,
  FinancialDashboardData,
  Project,
  TimeEntry,
  TimeTrackingSession,
  ProjectAnalytics,
  ProjectProfitabilityReport
} from '../types/financial';

// Use relative URL for nginx proxy in production, fallback for development
const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api');

// Create axios instance with auth interceptor
const apiClient = axios.create({
  baseURL: API_BASE_URL
});

apiClient.interceptors.request.use((config) => {
  const token = customAuthService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

class FinancialService {
  // ================ CLIENT MANAGEMENT ================
  async getClients(): Promise<Client[]> {
    try {
      const response = await apiClient.get('/financial/clients');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockClients();
    } catch (error) {
      console.warn('Using mock client data');
      return this.getMockClients();
    }
  }

  async createClient(clientData: Omit<Client, 'id' | 'created_at' | 'updated_at'>): Promise<Client> {
    try {
      const response = await apiClient.post('/financial/clients', clientData);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.warn('Using mock client creation');
      return {
        id: `client_${Date.now()}`,
        ...clientData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    }
  }

  async updateClient(id: string, updates: Partial<Client>): Promise<Client> {
    try {
      const response = await apiClient.put(`/financial/clients/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.warn('Using mock client update');
      const clients = await this.getClients();
      const client = clients.find(c => c.id === id);
      if (!client) throw new Error('Client not found');
      return { ...client, ...updates, updated_at: new Date().toISOString() };
    }
  }

  // ================ SERVICE MANAGEMENT ================
  async getServices(): Promise<Service[]> {
    try {
      const response = await apiClient.get('/financial/services');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockServices();
    } catch (error) {
      console.warn('Using mock service data');
      return this.getMockServices();
    }
  }

  async createService(serviceData: Omit<Service, 'id' | 'created_at' | 'updated_at'>): Promise<Service> {
    try {
      const response = await apiClient.post('/financial/services', serviceData);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.warn('Using mock service creation');
      return {
        id: `service_${Date.now()}`,
        ...serviceData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    }
  }

  // ================ INVOICE MANAGEMENT ================
  async getInvoices(filters?: { status?: string; client_id?: string }): Promise<Invoice[]> {
    try {
      const response = await apiClient.get('/invoices', { params: filters });
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockInvoices();
    } catch (error) {
      console.warn('Using mock invoice data');
      return this.getMockInvoices();
    }
  }

  async createInvoice(invoiceData: Omit<Invoice, 'id' | 'invoice_number' | 'created_at' | 'updated_at'>): Promise<Invoice> {
    try {
      const response = await apiClient.post('/invoices', invoiceData);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.warn('Using mock invoice creation');
      const invoices = await this.getInvoices();
      return {
        id: `inv_${Date.now()}`,
        invoice_number: `INV-${String(invoices.length + 1).padStart(4, '0')}`,
        ...invoiceData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as Invoice;
    }
  }

  async updateInvoiceStatus(id: string, status: Invoice['status']): Promise<Invoice> {
    try {
      const response = await apiClient.patch(`/invoices/${id}/status`, { status });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.warn('Using mock invoice status update');
      const invoices = await this.getInvoices();
      const invoice = invoices.find(i => i.id === id);
      if (!invoice) throw new Error('Invoice not found');
      return { ...invoice, status, updated_at: new Date().toISOString() };
    }
  }

  // ================ PAYMENT MANAGEMENT ================
  async getPayments(invoiceId?: string): Promise<Payment[]> {
    try {
      const params = invoiceId ? { invoice_id: invoiceId } : {};
      const response = await apiClient.get('/payments', { params });
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockPayments();
    } catch (error) {
      console.warn('Using mock payment data');
      return this.getMockPayments();
    }
  }

  async recordPayment(paymentData: Omit<Payment, 'id' | 'created_at' | 'updated_at'>): Promise<Payment> {
    try {
      const response = await apiClient.post('/payments', paymentData);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.warn('Using mock payment recording');
      return {
        id: `pay_${Date.now()}`,
        ...paymentData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    }
  }

  // ================ SUBSCRIPTION MANAGEMENT ================
  async getSubscriptions(): Promise<Subscription[]> {
    try {
      const response = await apiClient.get('/subscriptions');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockSubscriptions();
    } catch (error) {
      console.warn('Using mock subscription data');
      return this.getMockSubscriptions();
    }
  }

  async createSubscription(subscriptionData: Omit<Subscription, 'id' | 'created_at' | 'updated_at'>): Promise<Subscription> {
    try {
      const response = await apiClient.post('/subscriptions', subscriptionData);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.warn('Using mock subscription creation');
      return {
        id: `sub_${Date.now()}`,
        ...subscriptionData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as Subscription;
    }
  }

  // ================ ANALYTICS & REPORTING ================
  async getRevenueMetrics(period: { start_date: string; end_date: string }): Promise<RevenueMetrics> {
    try {
      const response = await apiClient.get('/financial/analytics/revenue', { params: period });
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockRevenueMetrics(period);
    } catch (error) {
      console.warn('Using mock revenue metrics');
      return this.getMockRevenueMetrics(period);
    }
  }

  async getClientRevenueBreakdown(): Promise<ClientRevenueBreakdown[]> {
    try {
      const response = await apiClient.get('/financial/analytics/client-breakdown');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockClientRevenueBreakdown();
    } catch (error) {
      console.warn('Using mock client revenue breakdown');
      return this.getMockClientRevenueBreakdown();
    }
  }

  async getFinancialSummary(): Promise<FinancialSummary> {
    try {
      const response = await apiClient.get('/financial/summary');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockFinancialSummary();
    } catch (error) {
      console.warn('Using mock financial summary');
      return this.getMockFinancialSummary();
    }
  }

  // ================ PROJECT MANAGEMENT ================
  async getProjects(): Promise<Project[]> {
    try {
      const response = await apiClient.get('/projects');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockProjects();
    } catch (error) {
      console.error('Error fetching projects:', error);
      return this.getMockProjects();
    }
  }

  async createProject(project: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Project> {
    try {
      const response = await apiClient.post('/projects', project);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    try {
      const response = await apiClient.put(`/projects/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.error('Error updating project:', error);
      throw error;
    }
  }

  async deleteProject(id: string): Promise<void> {
    try {
      const response = await apiClient.delete(`/projects/${id}`);
      if (!response.data.success) {
        throw new Error(response.data.error);
      }
    } catch (error) {
      console.error('Error deleting project:', error);
      throw error;
    }
  }

  // ================ TIME TRACKING ================
  async getTimeEntries(projectId?: string): Promise<TimeEntry[]> {
    try {
      const params = projectId ? { project_id: projectId } : {};
      const response = await apiClient.get('/time-entries', { params });
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockTimeEntries();
    } catch (error) {
      console.error('Error fetching time entries:', error);
      return this.getMockTimeEntries();
    }
  }

  async createTimeEntry(timeEntry: Omit<TimeEntry, 'id' | 'created_at' | 'updated_at'>): Promise<TimeEntry> {
    try {
      const response = await apiClient.post('/time-entries', timeEntry);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error) {
      console.error('Error creating time entry:', error);
      throw error;
    }
  }

  async startTimeTracking(session: Omit<TimeTrackingSession, 'id' | 'start_time' | 'is_active'>): Promise<TimeTrackingSession> {
    const sessionData = {
      ...session,
      id: crypto.randomUUID(),
      start_time: new Date().toISOString(),
      is_active: true
    };

    const activeSessions = JSON.parse(localStorage.getItem('active_time_sessions') || '[]');
    activeSessions.push(sessionData);
    localStorage.setItem('active_time_sessions', JSON.stringify(activeSessions));

    return sessionData;
  }

  async stopTimeTracking(sessionId: string): Promise<TimeEntry> {
    const activeSessions = JSON.parse(localStorage.getItem('active_time_sessions') || '[]');
    const sessionIndex = activeSessions.findIndex((s: TimeTrackingSession) => s.id === sessionId);

    if (sessionIndex === -1) {
      throw new Error('Active session not found');
    }

    const session = activeSessions[sessionIndex];
    const endTime = new Date();
    const startTime = new Date(session.start_time);
    const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

    const timeEntry = await this.createTimeEntry({
      project_id: session.project_id,
      project: {} as Project,
      user_id: session.user_id,
      user_name: 'Current User',
      task_description: session.task_description,
      hours: Math.round(hours * 100) / 100,
      billable: true,
      entry_date: startTime.toISOString().split('T')[0],
      start_time: session.start_time,
      end_time: endTime.toISOString(),
      is_running: false
    });

    activeSessions.splice(sessionIndex, 1);
    localStorage.setItem('active_time_sessions', JSON.stringify(activeSessions));

    return timeEntry;
  }

  async getActiveTimeSessions(): Promise<TimeTrackingSession[]> {
    return JSON.parse(localStorage.getItem('active_time_sessions') || '[]');
  }

  // ================ PROJECT ANALYTICS ================
  async getProjectAnalytics(projectId: string): Promise<ProjectAnalytics> {
    try {
      const response = await apiClient.get(`/projects/${projectId}/analytics`);
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockProjectAnalytics(projectId);
    } catch (error) {
      console.error('Error getting project analytics:', error);
      return this.getMockProjectAnalytics(projectId);
    }
  }

  async getProjectProfitabilityReport(): Promise<ProjectProfitabilityReport> {
    try {
      const response = await apiClient.get('/projects/profitability-report');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockProfitabilityReport();
    } catch (error) {
      console.error('Error generating profitability report:', error);
      return this.getMockProfitabilityReport();
    }
  }

  async getFinancialDashboardData(): Promise<FinancialDashboardData> {
    try {
      const response = await apiClient.get('/financial/dashboard');
      if (response.data.success) {
        return response.data.data;
      }
      return this.getMockFinancialDashboardData();
    } catch (error) {
      console.error('Error getting financial dashboard data:', error);
      return this.getMockFinancialDashboardData();
    }
  }

  // ================ MOCK DATA METHODS ================
  private getMockClients(): Client[] {
    return [
      {
        id: 'client_1',
        name: 'TechCorp Solutions',
        email: 'billing@techcorp.com',
        company: 'TechCorp Solutions',
        phone: '+1-555-0123',
        payment_terms: { net_days: 30, late_fee_percentage: 1.5 },
        default_currency: 'INR',
        tax_rate: 8.25,
        status: 'active',
        created_at: '2024-01-15T10:00:00Z',
        updated_at: '2024-01-15T10:00:00Z'
      },
      {
        id: 'client_2',
        name: 'Digital Marketing Pro',
        email: 'accounts@digitalmarketing.com',
        company: 'Digital Marketing Pro',
        payment_terms: { net_days: 15, discount_percentage: 2, discount_days: 10 },
        default_currency: 'INR',
        status: 'active',
        created_at: '2024-02-01T09:00:00Z',
        updated_at: '2024-02-01T09:00:00Z'
      }
    ];
  }

  private getMockServices(): Service[] {
    return [
      {
        id: 'service_1',
        name: 'SEO Audit & Strategy',
        description: 'Comprehensive SEO analysis and strategic planning',
        category: 'seo',
        pricing_type: 'fixed',
        base_price: 200000,
        currency: 'INR',
        tax_inclusive: false,
        status: 'active',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: 'service_2',
        name: 'Content Creation',
        description: 'Blog posts, articles, and web content',
        category: 'content',
        pricing_type: 'monthly',
        base_price: 95000,
        currency: 'INR',
        tax_inclusive: false,
        status: 'active',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      }
    ];
  }

  private getMockInvoices(): Invoice[] {
    const clients = this.getMockClients();
    const services = this.getMockServices();

    return [
      {
        id: 'inv_1',
        invoice_number: 'INV-2024-0001',
        client_id: 'client_1',
        client: clients[0],
        issue_date: '2024-01-15T00:00:00Z',
        due_date: '2024-02-14T00:00:00Z',
        status: 'paid',
        subtotal: 200000,
        tax_amount: 16500,
        discount_amount: 0,
        total_amount: 216500,
        paid_amount: 216500,
        currency: 'INR',
        items: [
          {
            id: 'item_1',
            service_id: 'service_1',
            service: services[0],
            description: 'SEO Audit & Strategy - Q1 2024',
            quantity: 1,
            rate: 200000,
            amount: 200000,
            tax_rate: 8.25
          }
        ],
        payment_terms: clients[0].payment_terms,
        notes: 'Thank you for your business!',
        sent_at: '2024-01-15T10:00:00Z',
        paid_at: '2024-02-01T15:30:00Z',
        created_at: '2024-01-15T09:00:00Z',
        updated_at: '2024-02-01T15:30:00Z'
      }
    ];
  }

  private getMockPayments(): Payment[] {
    return [
      {
        id: 'pay_1',
        invoice_id: 'inv_1',
        client_id: 'client_1',
        amount: 216500,
        currency: 'INR',
        payment_method: 'stripe',
        payment_date: '2024-02-01T15:30:00Z',
        reference_number: 'ch_1234567890',
        status: 'completed',
        gateway_transaction_id: 'txn_1234567890',
        created_at: '2024-02-01T15:30:00Z',
        updated_at: '2024-02-01T15:30:00Z'
      }
    ];
  }

  private getMockSubscriptions(): Subscription[] {
    const clients = this.getMockClients();
    const services = this.getMockServices();

    return [
      {
        id: 'sub_1',
        client_id: 'client_2',
        client: clients[1],
        service_id: 'service_2',
        service: services[1],
        plan_name: 'Content Pro Monthly',
        billing_cycle: 'monthly',
        amount: 95000,
        currency: 'INR',
        status: 'active',
        next_billing_date: '2024-03-01T00:00:00Z',
        last_billing_date: '2024-02-01T00:00:00Z',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      }
    ];
  }

  private getMockRevenueMetrics(period: { start_date: string; end_date: string }): RevenueMetrics {
    return {
      total_revenue: 3900000,
      monthly_recurring_revenue: 160000,
      annual_recurring_revenue: 1920000,
      average_revenue_per_client: 1300000,
      client_lifetime_value: 3840000,
      churn_rate: 5.2,
      growth_rate: 18.5,
      outstanding_invoices: 3,
      overdue_amount: 200000,
      profit_margin: 42.8,
      period
    };
  }

  private getMockClientRevenueBreakdown(): ClientRevenueBreakdown[] {
    return [
      {
        client_id: 'client_1',
        client_name: 'TechCorp Solutions',
        total_revenue: 1550000,
        monthly_revenue: 200000,
        outstanding_amount: 0,
        last_payment_date: '2024-02-01T15:30:00Z',
        services: [
          { service_name: 'SEO Audit', revenue: 1200000, invoices_count: 6 }
        ]
      }
    ];
  }

  private getMockFinancialSummary(): FinancialSummary {
    return {
      revenue: { this_month: 1025000, last_month: 865000, growth_rate: 18.6 },
      expenses: { this_month: 560000, last_month: 485000, change_rate: 15.3 },
      profit: { this_month: 465000, last_month: 380000, margin: 45.4 },
      outstanding: { amount: 392000, invoices_count: 4, overdue_count: 1 },
      clients: { active_count: 8, new_this_month: 2, churn_count: 0 }
    };
  }

  private getMockProjects(): Project[] {
    return [
      {
        id: '1',
        name: 'Website Redesign',
        description: 'Complete website redesign',
        client_id: 'client_1',
        client: this.getMockClients()[0],
        status: 'active',
        priority: 'high',
        budget: 25000,
        budget_type: 'fixed',
        currency: 'USD',
        start_date: '2024-01-15',
        end_date: '2024-03-15',
        estimated_hours: 200,
        actual_hours: 120,
        hourly_rate: 125,
        team_members: ['user_1'],
        created_by: 'user_1',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];
  }

  private getMockTimeEntries(): TimeEntry[] {
    return [
      {
        id: '1',
        project_id: '1',
        project: this.getMockProjects()[0],
        user_id: 'user_1',
        user_name: 'John Smith',
        task_description: 'Homepage design',
        hours: 4.5,
        billable: true,
        billable_rate: 125,
        entry_date: '2024-01-20',
        start_time: '09:00',
        end_time: '13:30',
        is_running: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];
  }

  private getMockProjectAnalytics(projectId: string): ProjectAnalytics {
    return {
      project_id: projectId,
      project_name: 'Sample Project',
      total_hours: 120,
      billable_hours: 100,
      non_billable_hours: 20,
      total_cost: 15000,
      billable_amount: 12500,
      invoiced_amount: 10000,
      outstanding_amount: 2500,
      profit_margin: 25.5,
      team_utilization: [],
      budget_utilization: {
        budget_used: 15000,
        budget_remaining: 10000,
        percentage_used: 60,
        on_track: true
      }
    };
  }

  private getMockProfitabilityReport(): ProjectProfitabilityReport {
    return {
      projects: [
        {
          id: '1',
          name: 'Website Redesign',
          client_name: 'TechCorp Solutions',
          budget: 25000,
          actual_cost: 15000,
          revenue: 20000,
          profit: 5000,
          profit_margin: 25.0,
          hours_logged: 120,
          completion_percentage: 75,
          status: 'active'
        }
      ],
      summary: {
        total_projects: 1,
        profitable_projects: 1,
        total_revenue: 20000,
        total_cost: 15000,
        average_profit_margin: 25.0
      }
    };
  }

  private getMockFinancialDashboardData(): FinancialDashboardData {
    return {
      summary: this.getMockFinancialSummary(),
      recent_invoices: this.getMockInvoices(),
      overdue_invoices: [],
      active_projects: this.getMockProjects(),
      recent_time_entries: this.getMockTimeEntries(),
      project_profitability: [this.getMockProjectAnalytics('1')],
      revenue_chart_data: [],
      client_revenue_breakdown: this.getMockClientRevenueBreakdown()
    };
  }
}

export const financialService = new FinancialService();
