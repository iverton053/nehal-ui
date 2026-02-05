/**
 * Spend Reconciliation Service
 *
 * Frontend service for Spend Reconciliation API endpoints including
 * reconciliation reports, invoices, and spend summaries.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Reconciliation Types
export interface ReconciliationResult {
  platform: string;
  accountName: string;
  period: string;
  reportedSpend: number;
  trackedSpend: number;
  invoicedSpend?: number;
  discrepancy: number;
  discrepancyPercent: number;
  status: 'matched' | 'minor_discrepancy' | 'major_discrepancy' | 'missing_data';
  recommendations: string[];
}

export interface SpendSummary {
  totalTracked: number;
  totalInvoiced: number;
  totalDiscrepancy: number;
  byPlatform: Record<string, {
    tracked: number;
    invoiced: number;
    discrepancy: number;
  }>;
}

export interface Invoice {
  _id: string;
  platform: string;
  invoiceNumber: string;
  invoiceDate: string;
  periodStart: string;
  periodEnd: string;
  totalAmount: number;
  currency: string;
  reconciliationStatus: 'pending' | 'matched' | 'discrepancy';
}

class SpendReconciliationApiService {
  private static instance: SpendReconciliationApiService;

  public static getInstance(): SpendReconciliationApiService {
    if (!SpendReconciliationApiService.instance) {
      SpendReconciliationApiService.instance = new SpendReconciliationApiService();
    }
    return SpendReconciliationApiService.instance;
  }

  // Get reconciliation results
  async getReconciliation(params?: { year?: number; month?: number }): Promise<{
    period: string;
    results: ReconciliationResult[];
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.year) queryParams.append('year', params.year.toString());
      if (params?.month) queryParams.append('month', params.month.toString());

      const response = await fetch(
        `${API_BASE_URL}/spend-reconciliation?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch reconciliation');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching reconciliation:', error);
      throw error;
    }
  }

  // Get spend summary
  async getSpendSummary(params?: { year?: number; month?: number }): Promise<SpendSummary> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.year) queryParams.append('year', params.year.toString());
      if (params?.month) queryParams.append('month', params.month.toString());

      const response = await fetch(
        `${API_BASE_URL}/spend-reconciliation/summary?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch spend summary');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching spend summary:', error);
      throw error;
    }
  }

  // Upload invoice
  async uploadInvoice(invoiceData: {
    platform: string;
    accountId: string;
    periodStart: string;
    periodEnd: string;
    amount: number;
    currency?: string;
    invoiceNumber?: string;
  }): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/spend-reconciliation/invoice`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(invoiceData)
        }
      );

      if (!response.ok) throw new Error('Failed to upload invoice');
    } catch (error) {
      console.error('Error uploading invoice:', error);
      throw error;
    }
  }

  // Get invoices
  async getInvoices(platform?: string): Promise<Invoice[]> {
    try {
      const queryParams = new URLSearchParams();
      if (platform) queryParams.append('platform', platform);

      const response = await fetch(
        `${API_BASE_URL}/spend-reconciliation/invoices?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch invoices');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching invoices:', error);
      throw error;
    }
  }

  // Delete invoice
  async deleteInvoice(invoiceNumber: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/spend-reconciliation/invoice/${invoiceNumber}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to delete invoice');
    } catch (error) {
      console.error('Error deleting invoice:', error);
      throw error;
    }
  }
}

export const spendReconciliationService = SpendReconciliationApiService.getInstance();
export default spendReconciliationService;
