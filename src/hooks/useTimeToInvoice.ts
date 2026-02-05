/**
 * useTimeToInvoice Hook
 *
 * Enables generating invoices from billable time entries.
 * Bridges Time Tracking and Financial sections.
 */

import { useCallback, useState } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useFinancialStore } from '../stores/financialStoreNew';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface TimeEntryForInvoice {
  id: string;
  description: string;
  hours: number;
  date: string;
  hourlyRate?: number;
  billedAmount?: number;
  category?: string;
  isBillable: boolean;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  relatedTo?: {
    entityType: string;
    entityId: string | { _id: string; name?: string };
  };
}

export interface TimeInvoiceLineItem {
  description: string;
  quantity: number; // hours
  unitPrice: number; // hourly rate
  amount: number;
  date: string;
  timeEntryId: string;
}

export interface GenerateInvoiceOptions {
  entries: TimeEntryForInvoice[];
  defaultHourlyRate?: number;
  dueInDays?: number;
  taxRate?: number;
  notes?: string;
  groupByCategory?: boolean;
}

export interface GenerateInvoiceResult {
  success: boolean;
  invoiceId?: string;
  invoiceNumber?: string;
  totalHours?: number;
  totalAmount?: number;
  error?: string;
}

export interface InvoicePreview {
  lineItems: TimeInvoiceLineItem[];
  totalHours: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  entriesCount: number;
}

/**
 * Generate invoice number
 */
function generateInvoiceNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `INV-${timestamp}-${random}`;
}

/**
 * Group entries by category
 */
function groupEntriesByCategory(entries: TimeEntryForInvoice[]): Map<string, TimeEntryForInvoice[]> {
  const grouped = new Map<string, TimeEntryForInvoice[]>();

  entries.forEach((entry) => {
    const category = entry.category || 'Other';
    if (!grouped.has(category)) {
      grouped.set(category, []);
    }
    grouped.get(category)!.push(entry);
  });

  return grouped;
}

export const useTimeToInvoice = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const createInvoice = useFinancialStore((state) => state.createInvoice);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  const [loading, setLoading] = useState(false);

  /**
   * Check if entries can be invoiced
   */
  const canGenerateInvoice = useCallback(
    (entries: TimeEntryForInvoice[]): { allowed: boolean; reason?: string } => {
      if (!selectedClient?.id) {
        return { allowed: false, reason: 'Please select a client first' };
      }

      if (!entries || entries.length === 0) {
        return { allowed: false, reason: 'No time entries selected' };
      }

      const billableEntries = entries.filter((e) => e.isBillable);
      if (billableEntries.length === 0) {
        return { allowed: false, reason: 'No billable entries in selection' };
      }

      const approvedEntries = billableEntries.filter((e) => e.status === 'approved');
      if (approvedEntries.length === 0) {
        return {
          allowed: false,
          reason: 'No approved billable entries. Please approve entries before invoicing.',
        };
      }

      return { allowed: true };
    },
    [selectedClient]
  );

  /**
   * Get billable approved entries from a list
   */
  const getInvoiceableEntries = useCallback(
    (entries: TimeEntryForInvoice[]): TimeEntryForInvoice[] => {
      return entries.filter((e) => e.isBillable && e.status === 'approved');
    },
    []
  );

  /**
   * Calculate line items from time entries
   */
  const calculateLineItems = useCallback(
    (
      entries: TimeEntryForInvoice[],
      defaultHourlyRate: number,
      groupByCategory: boolean = false
    ): TimeInvoiceLineItem[] => {
      const invoiceableEntries = getInvoiceableEntries(entries);

      if (groupByCategory) {
        const grouped = groupEntriesByCategory(invoiceableEntries);
        const lineItems: TimeInvoiceLineItem[] = [];

        grouped.forEach((categoryEntries, category) => {
          const totalHours = categoryEntries.reduce((sum, e) => sum + e.hours, 0);
          const avgRate =
            categoryEntries.reduce(
              (sum, e) => sum + (e.hourlyRate || defaultHourlyRate),
              0
            ) / categoryEntries.length;

          lineItems.push({
            description: `${category} - ${categoryEntries.length} time entries`,
            quantity: Math.round(totalHours * 100) / 100,
            unitPrice: avgRate,
            amount: Math.round(totalHours * avgRate * 100) / 100,
            date: categoryEntries[0].date,
            timeEntryId: categoryEntries.map((e) => e.id).join(','),
          });
        });

        return lineItems;
      }

      // Individual line items
      return invoiceableEntries.map((entry) => {
        const rate = entry.hourlyRate || defaultHourlyRate;
        return {
          description: entry.description,
          quantity: entry.hours,
          unitPrice: rate,
          amount: Math.round(entry.hours * rate * 100) / 100,
          date: entry.date,
          timeEntryId: entry.id,
        };
      });
    },
    [getInvoiceableEntries]
  );

  /**
   * Preview invoice before generating
   */
  const previewInvoice = useCallback(
    (
      entries: TimeEntryForInvoice[],
      defaultHourlyRate: number = 100,
      taxRate: number = 0,
      groupByCategory: boolean = false
    ): InvoicePreview => {
      const lineItems = calculateLineItems(entries, defaultHourlyRate, groupByCategory);

      const totalHours = lineItems.reduce((sum, item) => sum + item.quantity, 0);
      const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
      const taxAmount = Math.round((subtotal * taxRate) / 100 * 100) / 100;
      const total = subtotal + taxAmount;

      return {
        lineItems,
        totalHours: Math.round(totalHours * 100) / 100,
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount,
        total: Math.round(total * 100) / 100,
        entriesCount: getInvoiceableEntries(entries).length,
      };
    },
    [calculateLineItems, getInvoiceableEntries]
  );

  /**
   * Generate invoice from time entries
   */
  const generateInvoice = useCallback(
    async (options: GenerateInvoiceOptions): Promise<GenerateInvoiceResult> => {
      const {
        entries,
        defaultHourlyRate = 100,
        dueInDays = 30,
        taxRate = 0,
        notes,
        groupByCategory = false,
      } = options;

      setLoading(true);

      try {
        // Validate
        const { allowed, reason } = canGenerateInvoice(entries);
        if (!allowed) {
          return { success: false, error: reason };
        }

        const userId = authUser?.id || 'unknown-user';
        const userName = authUser?.full_name || authUser?.email || 'Unknown User';

        // Calculate preview
        const preview = previewInvoice(entries, defaultHourlyRate, taxRate, groupByCategory);

        // Generate dates
        const issueDate = new Date().toISOString().split('T')[0];
        const dueDate = new Date(Date.now() + dueInDays * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0];

        // Create invoice data
        const invoiceNumber = generateInvoiceNumber();
        const invoiceData = {
          invoice_number: invoiceNumber,
          client_id: selectedClient?.id || '',
          client_name: selectedClient?.name || selectedClient?.company || 'Unknown Client',
          client_email: selectedClient?.contact?.primaryEmail || selectedClient?.contact?.primary_email || '',
          issue_date: issueDate,
          due_date: dueDate,
          status: 'draft',
          currency: selectedClient?.business?.currency || 'USD',
          line_items: preview.lineItems.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            amount: item.amount,
          })),
          subtotal: preview.subtotal,
          tax_rate: taxRate,
          tax_amount: preview.taxAmount,
          discount_amount: 0,
          total_amount: preview.total,
          notes: notes || `Invoice for ${preview.totalHours} hours of work`,
          internal_notes: `Generated from ${preview.entriesCount} time entries`,
          created_by: userId,
        };

        // Create the invoice
        const createdInvoice = await createInvoice(invoiceData);

        // Mark time entries as billed (via API)
        const token = getAuthToken();
        const entryIds = preview.lineItems
          .flatMap((item) => item.timeEntryId.split(','))
          .filter((id) => id);

        for (const entryId of entryIds) {
          try {
            await fetch(`/api/time-tracking/${entryId}`, {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                billingStatus: 'billed',
                invoiceId: createdInvoice?.id || createdInvoice?._id,
              }),
            });
          } catch (err) {
            console.error(`Error updating time entry ${entryId}:`, err);
          }
        }

        // Log activity
        addActivity({
          type: 'new',
          icon: 'Receipt',
          message: `Invoice generated from time entries`,
          details: `${userName} created invoice for ${preview.totalHours}h (${preview.entriesCount} entries) - ${preview.total.toLocaleString()} ${selectedClient?.business?.currency || 'USD'}`,
          sectionId: 'financial',
        });

        return {
          success: true,
          invoiceId: createdInvoice?.id || createdInvoice?._id,
          invoiceNumber: createdInvoice?.invoice_number || invoiceNumber,
          totalHours: preview.totalHours,
          totalAmount: preview.total,
        };
      } catch (error: any) {
        console.error('Error generating invoice from time entries:', error);
        return {
          success: false,
          error: error.message || 'Failed to generate invoice',
        };
      } finally {
        setLoading(false);
      }
    },
    [
      selectedClient,
      authUser,
      createInvoice,
      addActivity,
      canGenerateInvoice,
      previewInvoice,
    ]
  );

  /**
   * Fetch unbilled approved entries
   */
  const fetchUnbilledEntries = useCallback(async (): Promise<TimeEntryForInvoice[]> => {
    try {
      const token = getAuthToken();

      const response = await fetch('/api/time-tracking?status=approved&billingStatus=unbilled', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        return data.data || data.entries || data || [];
      }

      return [];
    } catch (error) {
      console.error('Error fetching unbilled entries:', error);
      return [];
    }
  }, []);

  return {
    // State
    loading,

    // Queries
    canGenerateInvoice,
    getInvoiceableEntries,
    previewInvoice,
    fetchUnbilledEntries,

    // Actions
    generateInvoice,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
    defaultCurrency: selectedClient?.business?.currency || 'USD',
  };
};

export default useTimeToInvoice;
