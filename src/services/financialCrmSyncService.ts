/**
 * Financial-CRM Sync Service
 *
 * Syncs invoice and payment events to CRM contact activities.
 * Creates activity logs when invoices are sent, paid, or become overdue.
 * Updates contact lifecycle and payment tracking.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { crmValidationService } from './crmValidationService';
import { rateLimiterService } from './rateLimiterService';

// Activity types for financial events
export type FinancialActivityType =
  | 'invoice_created'
  | 'invoice_sent'
  | 'invoice_viewed'
  | 'invoice_paid'
  | 'invoice_overdue'
  | 'invoice_cancelled'
  | 'payment_received'
  | 'payment_failed'
  | 'payment_refunded';

export interface FinancialActivity {
  type: FinancialActivityType;
  contactId?: string;
  clientId: string;
  invoiceId?: string;
  paymentId?: string;
  amount?: number;
  currency?: string;
  invoiceNumber?: string;
  description: string;
  metadata?: Record<string, any>;
}

export interface SyncResult {
  success: boolean;
  activityId?: string;
  error?: string;
  contactUpdated?: boolean;
}

class FinancialCrmSyncService {
  private static instance: FinancialCrmSyncService;

  public static getInstance(): FinancialCrmSyncService {
    if (!FinancialCrmSyncService.instance) {
      FinancialCrmSyncService.instance = new FinancialCrmSyncService();
    }
    return FinancialCrmSyncService.instance;
  }

  /**
   * Log a financial event as a CRM activity
   */
  async logFinancialActivity(activity: FinancialActivity): Promise<SyncResult> {
    try {
      // Validate financial data before syncing
      const financialValidation = crmValidationService.validateFinancialData({
        amount: activity.amount,
        currency: activity.currency,
        invoiceNumber: activity.invoiceNumber
      });

      if (!financialValidation.valid) {
        console.warn('Financial data validation failed:', financialValidation.errors);
        return { success: false, error: financialValidation.errors.join(', ') };
      }

      // Use sanitized values
      const sanitizedAmount = financialValidation.sanitized.amount as number | undefined;
      const sanitizedCurrency = financialValidation.sanitized.currency as string || 'USD';
      const sanitizedInvoiceNumber = financialValidation.sanitized.invoiceNumber as string | undefined;

      // First, find the CRM contact associated with this client
      const contactId = activity.contactId || await this.findContactByClientId(activity.clientId);

      if (!contactId) {
        console.warn(`No CRM contact found for client ${activity.clientId}`);
        return { success: false, error: 'No CRM contact found for this client' };
      }

      // Validate activity data
      const activityValidation = crmValidationService.validateActivity({
        type: activity.type,
        title: this.getActivitySubject({ ...activity, amount: sanitizedAmount, currency: sanitizedCurrency, invoiceNumber: sanitizedInvoiceNumber }),
        description: activity.description,
        metadata: activity.metadata
      });

      // Create the activity in CRM with sanitized data
      const activityData = {
        type: this.mapActivityType(activity.type),
        subject: activityValidation.sanitized.title,
        content: crmValidationService.sanitizeDescription(activity.description),
        metadata: crmValidationService.sanitizeMetadata({
          financialEventType: activity.type,
          invoiceId: activity.invoiceId,
          invoiceNumber: sanitizedInvoiceNumber,
          paymentId: activity.paymentId,
          amount: sanitizedAmount,
          currency: sanitizedCurrency,
          ...activity.metadata
        })
      };

      const response = await rateLimiterService.executeWithRetry(
        () => fetch(
          `${API_BASE_URL}/crm/contacts/${contactId}/activities`,
          {
            method: 'POST',
            headers: {
              ...getAuthHeaders(),
              'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(activityData)
          }
        ),
        'default'
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to log activity');
      }

      const result = await response.json();

      // Update contact lifecycle based on activity type
      const contactUpdated = await this.updateContactLifecycle(contactId, activity);

      return {
        success: true,
        activityId: result.data?.id,
        contactUpdated
      };
    } catch (error) {
      console.error('Error logging financial activity to CRM:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Find CRM contact ID by financial client ID
   */
  private async findContactByClientId(clientId: string): Promise<string | null> {
    try {
      // Try to find contact by clientId reference
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts?clientId=${clientId}&limit=1`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (response.ok) {
        const data = await response.json();
        const contacts = data.data?.contacts || data.contacts || [];
        if (contacts.length > 0) {
          return contacts[0]._id || contacts[0].id;
        }
      }

      return null;
    } catch (error) {
      console.error('Error finding contact by client ID:', error);
      return null;
    }
  }

  /**
   * Map financial event type to CRM activity type
   */
  private mapActivityType(financialType: FinancialActivityType): string {
    const typeMap: Record<FinancialActivityType, string> = {
      invoice_created: 'note',
      invoice_sent: 'email',
      invoice_viewed: 'note',
      invoice_paid: 'deal',
      invoice_overdue: 'task',
      invoice_cancelled: 'note',
      payment_received: 'deal',
      payment_failed: 'task',
      payment_refunded: 'note'
    };
    return typeMap[financialType] || 'note';
  }

  /**
   * Generate activity subject line
   */
  private getActivitySubject(activity: FinancialActivity): string {
    const subjects: Record<FinancialActivityType, string> = {
      invoice_created: `Invoice ${activity.invoiceNumber || ''} created`,
      invoice_sent: `Invoice ${activity.invoiceNumber || ''} sent`,
      invoice_viewed: `Invoice ${activity.invoiceNumber || ''} viewed`,
      invoice_paid: `Invoice ${activity.invoiceNumber || ''} paid - ${this.formatCurrency(activity.amount, activity.currency)}`,
      invoice_overdue: `Invoice ${activity.invoiceNumber || ''} is overdue`,
      invoice_cancelled: `Invoice ${activity.invoiceNumber || ''} cancelled`,
      payment_received: `Payment received - ${this.formatCurrency(activity.amount, activity.currency)}`,
      payment_failed: `Payment failed - ${this.formatCurrency(activity.amount, activity.currency)}`,
      payment_refunded: `Payment refunded - ${this.formatCurrency(activity.amount, activity.currency)}`
    };
    return subjects[activity.type] || 'Financial activity';
  }

  /**
   * Format currency for display
   */
  private formatCurrency(amount?: number, currency?: string): string {
    if (amount === undefined) return '';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  }

  /**
   * Update contact lifecycle based on payment activity
   */
  private async updateContactLifecycle(
    contactId: string,
    activity: FinancialActivity
  ): Promise<boolean> {
    try {
      // Only update lifecycle for payment-related activities
      if (!['invoice_paid', 'payment_received'].includes(activity.type)) {
        return false;
      }

      // Move contact to 'customer' lifecycle stage when they pay
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts/${contactId}`,
        {
          method: 'PUT',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            lifecycleStage: 'customer',
            leadStatus: 'connected'
          })
        }
      );

      return response.ok;
    } catch (error) {
      console.error('Error updating contact lifecycle:', error);
      return false;
    }
  }

  // ==================== CONVENIENCE METHODS ====================

  /**
   * Log invoice sent event
   */
  async onInvoiceSent(params: {
    clientId: string;
    invoiceId: string;
    invoiceNumber: string;
    amount: number;
    currency?: string;
    recipientEmail?: string;
  }): Promise<SyncResult> {
    return this.logFinancialActivity({
      type: 'invoice_sent',
      clientId: params.clientId,
      invoiceId: params.invoiceId,
      invoiceNumber: params.invoiceNumber,
      amount: params.amount,
      currency: params.currency,
      description: `Invoice #${params.invoiceNumber} sent to ${params.recipientEmail || 'client'} for ${this.formatCurrency(params.amount, params.currency)}`
    });
  }

  /**
   * Log invoice paid event
   */
  async onInvoicePaid(params: {
    clientId: string;
    invoiceId: string;
    invoiceNumber: string;
    amount: number;
    currency?: string;
    paymentMethod?: string;
  }): Promise<SyncResult> {
    return this.logFinancialActivity({
      type: 'invoice_paid',
      clientId: params.clientId,
      invoiceId: params.invoiceId,
      invoiceNumber: params.invoiceNumber,
      amount: params.amount,
      currency: params.currency,
      description: `Invoice #${params.invoiceNumber} paid via ${params.paymentMethod || 'unknown method'}`,
      metadata: { paymentMethod: params.paymentMethod }
    });
  }

  /**
   * Log invoice overdue event
   */
  async onInvoiceOverdue(params: {
    clientId: string;
    invoiceId: string;
    invoiceNumber: string;
    amount: number;
    currency?: string;
    daysOverdue: number;
  }): Promise<SyncResult> {
    return this.logFinancialActivity({
      type: 'invoice_overdue',
      clientId: params.clientId,
      invoiceId: params.invoiceId,
      invoiceNumber: params.invoiceNumber,
      amount: params.amount,
      currency: params.currency,
      description: `Invoice #${params.invoiceNumber} is ${params.daysOverdue} days overdue. Amount due: ${this.formatCurrency(params.amount, params.currency)}`,
      metadata: { daysOverdue: params.daysOverdue }
    });
  }

  /**
   * Log payment received event
   */
  async onPaymentReceived(params: {
    clientId: string;
    paymentId: string;
    invoiceId?: string;
    invoiceNumber?: string;
    amount: number;
    currency?: string;
    paymentMethod: string;
  }): Promise<SyncResult> {
    return this.logFinancialActivity({
      type: 'payment_received',
      clientId: params.clientId,
      paymentId: params.paymentId,
      invoiceId: params.invoiceId,
      invoiceNumber: params.invoiceNumber,
      amount: params.amount,
      currency: params.currency,
      description: `Payment of ${this.formatCurrency(params.amount, params.currency)} received via ${params.paymentMethod}`,
      metadata: { paymentMethod: params.paymentMethod }
    });
  }

  /**
   * Log payment failed event
   */
  async onPaymentFailed(params: {
    clientId: string;
    paymentId: string;
    amount: number;
    currency?: string;
    reason?: string;
  }): Promise<SyncResult> {
    return this.logFinancialActivity({
      type: 'payment_failed',
      clientId: params.clientId,
      paymentId: params.paymentId,
      amount: params.amount,
      currency: params.currency,
      description: `Payment of ${this.formatCurrency(params.amount, params.currency)} failed${params.reason ? `: ${params.reason}` : ''}`,
      metadata: { failureReason: params.reason }
    });
  }

  /**
   * Batch sync multiple financial events
   */
  async batchSync(activities: FinancialActivity[]): Promise<{
    successful: number;
    failed: number;
    results: SyncResult[];
  }> {
    const results: SyncResult[] = [];
    let successful = 0;
    let failed = 0;

    for (const activity of activities) {
      const result = await this.logFinancialActivity(activity);
      results.push(result);

      if (result.success) {
        successful++;
      } else {
        failed++;
      }

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return { successful, failed, results };
  }
}

// Export singleton instance
export const financialCrmSyncService = FinancialCrmSyncService.getInstance();
export default financialCrmSyncService;
