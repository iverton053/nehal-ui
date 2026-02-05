/**
 * CRM Services Index
 *
 * Centralized exports for all CRM sync services.
 * Import from here for consistent access to CRM functionality.
 */

// Re-export all CRM sync services
export { emailCrmSyncService } from './emailCrmSyncService';
export { socialLeadCrmSyncService } from './socialLeadCrmSyncService';
export { financialCrmSyncService } from './financialCrmSyncService';
export { communicationCrmSyncService } from './communicationCrmSyncService';
export { portalCrmSyncService } from './portalCrmSyncService';

// Re-export validation service
export { crmValidationService } from './crmValidationService';

// Re-export rate limiter service
export { rateLimiterService } from './rateLimiterService';
export type { ProviderType, RateLimitConfig } from './rateLimiterService';

// Re-export bulk operations service
export { bulkOperationsService } from './bulkOperationsService';
export type { BatchConfig, BatchResult, ContactBulkData, ActivityBulkData } from './bulkOperationsService';

// Re-export types
export type { EmailEventType } from './emailCrmSyncService';
export type { SocialPlatform, SocialLeadEventType } from './socialLeadCrmSyncService';
export type { ValidationResult, ContactData, ActivityData, FinancialData } from './crmValidationService';
