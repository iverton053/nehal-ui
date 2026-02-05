/**
 * useDealToInvoice Hook
 *
 * Enables creating invoices directly from won CRM deals.
 * Transforms Deal data to Invoice format and creates invoices.
 */

import { useCallback } from 'react';
import { useCRMStore } from '../stores/crmStore';
import { useFinancialStore } from '../stores/financialStoreNew';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { Deal, Contact } from '../types/crm';

export interface DealToInvoiceOptions {
  deal: Deal;
  lineItems?: InvoiceLineItem[];
  notes?: string;
  dueInDays?: number;
  taxRate?: number;
  discountAmount?: number;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateInvoiceFromDealResult {
  success: boolean;
  invoiceId?: string;
  invoiceNumber?: string;
  error?: string;
}

/**
 * Generate line items from deal data
 */
function generateDefaultLineItems(deal: Deal): InvoiceLineItem[] {
  // If deal has products, create line items for each
  if (deal.products && deal.products.length > 0) {
    const pricePerProduct = deal.value / deal.products.length;
    return deal.products.map((product) => ({
      description: product,
      quantity: 1,
      unitPrice: pricePerProduct,
    }));
  }

  // Otherwise, create a single line item with the deal title
  return [
    {
      description: deal.title || 'Professional Services',
      quantity: 1,
      unitPrice: deal.value,
    },
  ];
}

/**
 * Calculate invoice totals
 */
function calculateTotals(
  lineItems: InvoiceLineItem[],
  taxRate: number = 0,
  discountAmount: number = 0
): { subtotal: number; tax: number; discount: number; total: number } {
  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const tax = (subtotal * taxRate) / 100;
  const discount = discountAmount;
  const total = subtotal + tax - discount;

  return { subtotal, tax, discount, total };
}

/**
 * Generate invoice number
 */
function generateInvoiceNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `INV-${timestamp}-${random}`;
}

export const useDealToInvoice = () => {
  const contacts = useCRMStore((state) => state.contacts);
  const updateDeal = useCRMStore((state) => state.updateDeal);
  const createInvoice = useFinancialStore((state) => state.createInvoice);
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  /**
   * Check if a deal can be converted to an invoice
   */
  const canCreateInvoice = useCallback(
    (deal: Deal): { allowed: boolean; reason?: string } => {
      if (!selectedClient?.id) {
        return { allowed: false, reason: 'Please select a client first' };
      }

      if (!deal.value || deal.value <= 0) {
        return { allowed: false, reason: 'Deal must have a positive value' };
      }

      // Only allow invoicing for deals in certain stages
      const invoiceableStages = ['proposal', 'negotiation', 'closed_won'];
      if (!invoiceableStages.includes(deal.stage)) {
        return {
          allowed: false,
          reason: `Deal must be in proposal, negotiation, or closed won stage. Current stage: ${deal.stage}`,
        };
      }

      return { allowed: true };
    },
    [selectedClient]
  );

  /**
   * Get contact information for the deal
   */
  const getDealContact = useCallback(
    (deal: Deal): Contact | undefined => {
      return contacts.find((c) => c.id === deal.contact_id);
    },
    [contacts]
  );

  /**
   * Create an invoice from a deal
   */
  const createInvoiceFromDeal = useCallback(
    async (options: DealToInvoiceOptions): Promise<CreateInvoiceFromDealResult> => {
      const {
        deal,
        lineItems,
        notes,
        dueInDays = 30,
        taxRate = 0,
        discountAmount = 0,
      } = options;

      try {
        // Validate
        const { allowed, reason } = canCreateInvoice(deal);
        if (!allowed) {
          return { success: false, error: reason };
        }

        const userId = authUser?.id || 'unknown-user';
        const userName = authUser?.full_name || authUser?.email || 'Unknown User';

        // Get contact info
        const contact = getDealContact(deal);

        // Generate line items
        const finalLineItems = lineItems || generateDefaultLineItems(deal);

        // Calculate totals
        const totals = calculateTotals(finalLineItems, taxRate, discountAmount);

        // Generate dates
        const issueDate = new Date().toISOString().split('T')[0];
        const dueDate = new Date(Date.now() + dueInDays * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0];

        // Create invoice data
        const invoiceData = {
          invoice_number: generateInvoiceNumber(),
          client_id: selectedClient?.id || '',
          client_name: contact?.company || contact?.name || selectedClient?.name || 'Unknown Client',
          client_email: contact?.email || '',
          issue_date: issueDate,
          due_date: dueDate,
          status: 'draft',
          currency: deal.currency || 'USD',
          line_items: finalLineItems.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            amount: item.quantity * item.unitPrice,
          })),
          subtotal: totals.subtotal,
          tax_rate: taxRate,
          tax_amount: totals.tax,
          discount_amount: totals.discount,
          total_amount: totals.total,
          notes: notes || `Invoice for: ${deal.title}\n\n${deal.description || ''}`,
          internal_notes: `Created from deal: ${deal.id}`,
          deal_id: deal.id,
          created_by: userId,
        };

        // Create the invoice
        const createdInvoice = await createInvoice(invoiceData);

        // Add note to deal
        if (createdInvoice) {
          const newNote = {
            id: `note-${Date.now()}`,
            content: `Invoice ${createdInvoice.invoice_number || invoiceData.invoice_number} created for ${totals.total.toLocaleString()} ${deal.currency || 'USD'}`,
            created_at: new Date().toISOString(),
            created_by: userId,
            type: 'note' as const,
          };

          await updateDeal(deal.id, {
            notes: [...(deal.notes || []), newNote],
          });
        }

        // Log activity
        addActivity({
          type: 'new',
          icon: 'Receipt',
          message: `Invoice created from deal: ${deal.title}`,
          details: `${userName} created invoice for ${totals.total.toLocaleString()} ${deal.currency || 'USD'}`,
          sectionId: 'financial',
        });

        return {
          success: true,
          invoiceId: createdInvoice?.id || createdInvoice?._id,
          invoiceNumber: createdInvoice?.invoice_number || invoiceData.invoice_number,
        };
      } catch (error: any) {
        console.error('Error creating invoice from deal:', error);
        return {
          success: false,
          error: error.message || 'Failed to create invoice from deal',
        };
      }
    },
    [
      selectedClient,
      authUser,
      contacts,
      createInvoice,
      updateDeal,
      addActivity,
      canCreateInvoice,
      getDealContact,
    ]
  );

  /**
   * Get suggested line items from a deal
   */
  const getSuggestedLineItems = useCallback(
    (deal: Deal): InvoiceLineItem[] => {
      return generateDefaultLineItems(deal);
    },
    []
  );

  /**
   * Calculate invoice preview
   */
  const getInvoicePreview = useCallback(
    (
      deal: Deal,
      lineItems?: InvoiceLineItem[],
      taxRate?: number,
      discountAmount?: number
    ) => {
      const items = lineItems || generateDefaultLineItems(deal);
      const totals = calculateTotals(items, taxRate, discountAmount);
      const contact = getDealContact(deal);

      return {
        clientName: contact?.company || contact?.name || 'Unknown Client',
        clientEmail: contact?.email || '',
        currency: deal.currency || 'USD',
        lineItems: items,
        ...totals,
      };
    },
    [getDealContact]
  );

  return {
    createInvoiceFromDeal,
    canCreateInvoice,
    getDealContact,
    getSuggestedLineItems,
    getInvoicePreview,
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useDealToInvoice;
