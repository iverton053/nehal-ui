/**
 * Bulk Operations Service
 *
 * Optimizes batch operations for CRM sync with proper batching,
 * progress tracking, and error handling.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { rateLimiterService, ProviderType } from './rateLimiterService';
import { crmValidationService } from './crmValidationService';

interface BatchConfig {
  batchSize: number;
  delayBetweenBatches: number;
  maxConcurrent: number;
  provider: ProviderType;
}

interface BatchResult<T> {
  successful: T[];
  failed: Array<{ item: T; error: string }>;
  totalProcessed: number;
  totalSuccess: number;
  totalFailed: number;
  duration: number;
}

interface ContactBulkData {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  lifecycleStage?: string;
  source?: string;
  tags?: string[];
  customFields?: Record<string, unknown>;
}

interface ActivityBulkData {
  contactId: string;
  type: string;
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

type ProgressCallback = (processed: number, total: number, currentBatch: number) => void;

const DEFAULT_CONFIG: BatchConfig = {
  batchSize: 25,
  delayBetweenBatches: 1000,
  maxConcurrent: 5,
  provider: 'default'
};

class BulkOperationsService {
  private static instance: BulkOperationsService;

  private constructor() {}

  static getInstance(): BulkOperationsService {
    if (!BulkOperationsService.instance) {
      BulkOperationsService.instance = new BulkOperationsService();
    }
    return BulkOperationsService.instance;
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async bulkCreateContacts(
    contacts: ContactBulkData[],
    config: Partial<BatchConfig> = {},
    onProgress?: ProgressCallback
  ): Promise<BatchResult<ContactBulkData>> {
    const startTime = Date.now();
    const cfg = { ...DEFAULT_CONFIG, ...config };
    const successful: ContactBulkData[] = [];
    const failed: Array<{ item: ContactBulkData; error: string }> = [];

    const validatedContacts: ContactBulkData[] = [];
    for (const contact of contacts) {
      const validation = crmValidationService.validateContact(contact);
      if (validation.valid) {
        validatedContacts.push({
          ...contact,
          email: validation.sanitized.email as string,
          firstName: validation.sanitized.firstName as string,
          lastName: validation.sanitized.lastName as string
        });
      } else {
        failed.push({ item: contact, error: validation.errors.join(', ') });
      }
    }

    const batches = this.chunkArray(validatedContacts, cfg.batchSize);
    let processedCount = 0;

    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];

      try {
        const response = await rateLimiterService.executeWithRetry(
          () => fetch(`${API_BASE_URL}/crm/contacts/bulk`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ contacts: batch })
          }),
          cfg.provider
        );

        if (response.ok) {
          const result = await response.json();
          if (result.created) successful.push(...batch.slice(0, result.created.length));
          if (result.failed) {
            result.failed.forEach((f: { index: number; error: string }) => {
              failed.push({ item: batch[f.index], error: f.error });
            });
          }
        } else {
          for (const contact of batch) {
            try {
              const individualResponse = await rateLimiterService.executeWithRetry(
                () => fetch(`${API_BASE_URL}/crm/contacts`, {
                  method: 'POST',
                  headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                  body: JSON.stringify(contact)
                }),
                cfg.provider
              );
              if (individualResponse.ok) successful.push(contact);
              else {
                const error = await individualResponse.json();
                failed.push({ item: contact, error: error.message || 'Failed' });
              }
            } catch (error) {
              failed.push({ item: contact, error: String(error) });
            }
          }
        }
      } catch (error) {
        batch.forEach(contact => failed.push({ item: contact, error: String(error) }));
      }

      processedCount += batch.length;
      onProgress?.(processedCount, contacts.length, batchIndex + 1);

      if (batchIndex < batches.length - 1) await this.delay(cfg.delayBetweenBatches);
    }

    return { successful, failed, totalProcessed: contacts.length, totalSuccess: successful.length, totalFailed: failed.length, duration: Date.now() - startTime };
  }

  async bulkCreateActivities(
    activities: ActivityBulkData[],
    config: Partial<BatchConfig> = {},
    onProgress?: ProgressCallback
  ): Promise<BatchResult<ActivityBulkData>> {
    const startTime = Date.now();
    const cfg = { ...DEFAULT_CONFIG, ...config };
    const successful: ActivityBulkData[] = [];
    const failed: Array<{ item: ActivityBulkData; error: string }> = [];

    const validatedActivities: ActivityBulkData[] = [];
    for (const activity of activities) {
      const validation = crmValidationService.validateActivity({
        type: activity.type,
        title: activity.title,
        description: activity.description,
        metadata: activity.metadata
      });
      if (validation.valid) {
        validatedActivities.push({ ...activity, title: validation.sanitized.title as string });
      } else {
        failed.push({ item: activity, error: validation.errors.join(', ') });
      }
    }

    const byContact = new Map<string, ActivityBulkData[]>();
    validatedActivities.forEach(activity => {
      const existing = byContact.get(activity.contactId) || [];
      existing.push(activity);
      byContact.set(activity.contactId, existing);
    });

    let processedCount = 0;
    const contactIds = Array.from(byContact.keys());
    const contactBatches = this.chunkArray(contactIds, cfg.batchSize);

    for (let batchIndex = 0; batchIndex < contactBatches.length; batchIndex++) {
      const contactBatch = contactBatches[batchIndex];

      const promises = contactBatch.map(async contactId => {
        const contactActivities = byContact.get(contactId) || [];
        for (const activity of contactActivities) {
          try {
            const response = await rateLimiterService.executeWithRetry(
              () => fetch(`${API_BASE_URL}/crm/contacts/${contactId}/activities`, {
                method: 'POST',
                headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: activity.type, subject: activity.title, content: activity.description, metadata: activity.metadata })
              }),
              cfg.provider
            );
            if (response.ok) successful.push(activity);
            else {
              const error = await response.json();
              failed.push({ item: activity, error: error.message || 'Failed' });
            }
          } catch (error) {
            failed.push({ item: activity, error: String(error) });
          }
        }
        return contactActivities.length;
      });

      const results = await Promise.all(promises);
      processedCount += results.reduce((a, b) => a + b, 0);
      onProgress?.(processedCount, activities.length, batchIndex + 1);

      if (batchIndex < contactBatches.length - 1) await this.delay(cfg.delayBetweenBatches);
    }

    return { successful, failed, totalProcessed: activities.length, totalSuccess: successful.length, totalFailed: failed.length, duration: Date.now() - startTime };
  }

  getOptimalBatchSize(totalItems: number, avgItemSizeBytes: number = 500): number {
    const targetBatchSizeBytes = 100 * 1024;
    const calculatedBatchSize = Math.floor(targetBatchSizeBytes / avgItemSizeBytes);
    return Math.min(100, Math.max(10, calculatedBatchSize));
  }
}

export const bulkOperationsService = BulkOperationsService.getInstance();
export type { BatchConfig, BatchResult, ContactBulkData, ActivityBulkData };
