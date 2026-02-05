/**
 * CRM Validation Service
 *
 * Centralized validation for all data before syncing to CRM.
 * Ensures data integrity, format consistency, and sanitization.
 */

export interface ValidationResult {
  valid: boolean;
  sanitized: Record<string, unknown>;
  errors: string[];
  warnings: string[];
}

export interface ContactData {
  email?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  [key: string]: unknown;
}

export interface ActivityData {
  type: string;
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface FinancialData {
  amount?: number;
  currency?: string;
  invoiceNumber?: string;
  [key: string]: unknown;
}

class CRMValidationService {
  private static instance: CRMValidationService;

  // Supported currencies
  private readonly validCurrencies = new Set([
    'USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'CNY', 'CHF', 'NZD',
    'SGD', 'HKD', 'KRW', 'MXN', 'BRL', 'ZAR', 'AED', 'SAR', 'THB', 'MYR'
  ]);

  // Activity types
  private readonly validActivityTypes = new Set([
    'email_sent', 'email_opened', 'email_clicked', 'email_replied', 'email_bounced', 'email_unsubscribed',
    'form_submitted', 'page_visited', 'cta_clicked', 'resource_downloaded', 'video_watched',
    'lead_captured', 'lead_qualified', 'lead_engaged', 'lead_converted', 'dm_received',
    'invoice_sent', 'invoice_paid', 'invoice_overdue', 'payment_received', 'partial_payment',
    'meeting_scheduled', 'meeting_completed', 'meeting_cancelled', 'message_sent', 'conversation_started',
    'portal_accessed', 'file_downloaded', 'calendar_booked', 'campaign_engaged'
  ]);

  private constructor() {}

  static getInstance(): CRMValidationService {
    if (!CRMValidationService.instance) {
      CRMValidationService.instance = new CRMValidationService();
    }
    return CRMValidationService.instance;
  }

  // ==================== EMAIL VALIDATION ====================

  isValidEmail(email: string): boolean {
    if (!email || typeof email !== 'string') return false;
    // RFC 5322 compliant regex (simplified)
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return emailRegex.test(email) && email.length <= 254;
  }

  sanitizeEmail(email: string): string {
    if (!email) return '';
    return email.toLowerCase().trim();
  }

  // ==================== PHONE VALIDATION ====================

  isValidPhone(phone: string): boolean {
    if (!phone || typeof phone !== 'string') return false;
    // Remove all non-digit characters except + for country code
    const cleaned = phone.replace(/[^\d+]/g, '');
    // Phone should be between 7 and 15 digits (E.164 standard)
    return cleaned.length >= 7 && cleaned.length <= 16;
  }

  normalizePhone(phone: string): string {
    if (!phone) return '';
    // Remove all non-digit characters except + for country code
    let cleaned = phone.replace(/[^\d+]/g, '');
    // Ensure + is only at the start
    if (cleaned.includes('+') && !cleaned.startsWith('+')) {
      cleaned = cleaned.replace(/\+/g, '');
    }
    return cleaned;
  }

  // ==================== NAME VALIDATION ====================

  sanitizeName(name: string): string {
    if (!name || typeof name !== 'string') return '';
    // Remove extra whitespace, trim, and limit length
    return name.replace(/\s+/g, ' ').trim().substring(0, 100);
  }

  parseFullName(fullName: string): { firstName: string; lastName: string } {
    if (!fullName) return { firstName: '', lastName: '' };
    const parts = this.sanitizeName(fullName).split(' ');
    return {
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || ''
    };
  }

  // ==================== TEXT VALIDATION ====================

  sanitizeText(text: string, maxLength: number = 500): string {
    if (!text || typeof text !== 'string') return '';
    // Remove control characters, trim whitespace
    return text
      .replace(/[\x00-\x1F\x7F]/g, '')
      .trim()
      .substring(0, maxLength);
  }

  sanitizeDescription(description: string): string {
    return this.sanitizeText(description, 2000);
  }

  sanitizeTitle(title: string): string {
    return this.sanitizeText(title, 200);
  }

  // ==================== FINANCIAL VALIDATION ====================

  isValidCurrency(currency: string): boolean {
    if (!currency) return false;
    return this.validCurrencies.has(currency.toUpperCase());
  }

  isValidAmount(amount: unknown): boolean {
    if (amount === null || amount === undefined) return false;
    const num = Number(amount);
    return !isNaN(num) && isFinite(num) && num >= 0;
  }

  sanitizeAmount(amount: unknown): number {
    const num = Number(amount);
    if (isNaN(num) || !isFinite(num)) return 0;
    // Round to 2 decimal places
    return Math.round(Math.max(0, num) * 100) / 100;
  }

  sanitizeCurrency(currency: string): string {
    if (!currency) return 'USD';
    const upper = currency.toUpperCase().trim();
    return this.validCurrencies.has(upper) ? upper : 'USD';
  }

  isValidInvoiceNumber(invoiceNumber: string): boolean {
    if (!invoiceNumber) return false;
    // Invoice number should be alphanumeric with optional dashes/underscores
    return /^[A-Za-z0-9_-]{1,50}$/.test(invoiceNumber);
  }

  // ==================== ACTIVITY VALIDATION ====================

  isValidActivityType(type: string): boolean {
    return this.validActivityTypes.has(type);
  }

  // ==================== URL VALIDATION ====================

  isValidUrl(url: string): boolean {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  sanitizeUrl(url: string): string {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      return parsed.href;
    } catch {
      return '';
    }
  }

  // ==================== METADATA VALIDATION ====================

  sanitizeMetadata(metadata: Record<string, unknown>): Record<string, unknown> {
    if (!metadata || typeof metadata !== 'object') return {};

    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(metadata)) {
      // Sanitize key
      const cleanKey = key.replace(/[^\w.-]/g, '_').substring(0, 50);

      // Sanitize value based on type
      if (typeof value === 'string') {
        sanitized[cleanKey] = this.sanitizeText(value, 1000);
      } else if (typeof value === 'number') {
        sanitized[cleanKey] = isFinite(value) ? value : 0;
      } else if (typeof value === 'boolean') {
        sanitized[cleanKey] = value;
      } else if (value === null || value === undefined) {
        // Skip null/undefined
      } else if (Array.isArray(value)) {
        sanitized[cleanKey] = value.slice(0, 100).map(v =>
          typeof v === 'string' ? this.sanitizeText(v, 200) : v
        );
      } else if (typeof value === 'object') {
        // Nested object - limit depth
        sanitized[cleanKey] = this.sanitizeMetadata(value as Record<string, unknown>);
      }
    }
    return sanitized;
  }

  // ==================== COMPOSITE VALIDATORS ====================

  validateContact(contact: ContactData): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const sanitized: Record<string, unknown> = {};

    // Email (required for most CRM operations)
    if (contact.email) {
      const cleanEmail = this.sanitizeEmail(contact.email);
      if (this.isValidEmail(cleanEmail)) {
        sanitized.email = cleanEmail;
      } else {
        errors.push(`Invalid email format: ${contact.email}`);
      }
    }

    // Phone
    if (contact.phone) {
      const cleanPhone = this.normalizePhone(contact.phone);
      if (this.isValidPhone(cleanPhone)) {
        sanitized.phone = cleanPhone;
      } else {
        warnings.push(`Invalid phone format: ${contact.phone}`);
      }
    }

    // Names
    if (contact.fullName) {
      const { firstName, lastName } = this.parseFullName(contact.fullName);
      sanitized.firstName = firstName;
      sanitized.lastName = lastName;
      sanitized.fullName = this.sanitizeName(contact.fullName);
    } else {
      if (contact.firstName) {
        sanitized.firstName = this.sanitizeName(contact.firstName);
      }
      if (contact.lastName) {
        sanitized.lastName = this.sanitizeName(contact.lastName);
      }
    }

    // Company & Job Title
    if (contact.company) {
      sanitized.company = this.sanitizeText(contact.company, 200);
    }
    if (contact.jobTitle) {
      sanitized.jobTitle = this.sanitizeText(contact.jobTitle, 100);
    }

    // Copy other fields with basic sanitization
    for (const [key, value] of Object.entries(contact)) {
      if (!['email', 'phone', 'fullName', 'firstName', 'lastName', 'company', 'jobTitle'].includes(key)) {
        if (typeof value === 'string') {
          sanitized[key] = this.sanitizeText(value);
        } else {
          sanitized[key] = value;
        }
      }
    }

    return {
      valid: errors.length === 0,
      sanitized,
      errors,
      warnings
    };
  }

  validateActivity(activity: ActivityData): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const sanitized: Record<string, unknown> = {};

    // Type (required)
    if (!activity.type) {
      errors.push('Activity type is required');
    } else if (!this.isValidActivityType(activity.type)) {
      warnings.push(`Unknown activity type: ${activity.type}`);
      sanitized.type = activity.type; // Still allow custom types with warning
    } else {
      sanitized.type = activity.type;
    }

    // Title (required)
    if (!activity.title) {
      errors.push('Activity title is required');
    } else {
      sanitized.title = this.sanitizeTitle(activity.title);
    }

    // Description
    if (activity.description) {
      sanitized.description = this.sanitizeDescription(activity.description);
    }

    // Metadata
    if (activity.metadata) {
      sanitized.metadata = this.sanitizeMetadata(activity.metadata);
    }

    return {
      valid: errors.length === 0,
      sanitized,
      errors,
      warnings
    };
  }

  validateFinancialData(data: FinancialData): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const sanitized: Record<string, unknown> = {};

    // Amount
    if (data.amount !== undefined) {
      if (this.isValidAmount(data.amount)) {
        sanitized.amount = this.sanitizeAmount(data.amount);
      } else {
        errors.push(`Invalid amount: ${data.amount}`);
      }
    }

    // Currency
    if (data.currency) {
      if (this.isValidCurrency(data.currency)) {
        sanitized.currency = this.sanitizeCurrency(data.currency);
      } else {
        warnings.push(`Unknown currency: ${data.currency}, defaulting to USD`);
        sanitized.currency = 'USD';
      }
    }

    // Invoice Number
    if (data.invoiceNumber) {
      if (this.isValidInvoiceNumber(data.invoiceNumber)) {
        sanitized.invoiceNumber = data.invoiceNumber;
      } else {
        warnings.push(`Invalid invoice number format: ${data.invoiceNumber}`);
        sanitized.invoiceNumber = data.invoiceNumber.replace(/[^A-Za-z0-9_-]/g, '').substring(0, 50);
      }
    }

    // Copy other fields
    for (const [key, value] of Object.entries(data)) {
      if (!['amount', 'currency', 'invoiceNumber'].includes(key)) {
        sanitized[key] = value;
      }
    }

    return {
      valid: errors.length === 0,
      sanitized,
      errors,
      warnings
    };
  }

  // ==================== QUICK VALIDATORS ====================

  validateEmail(email: string): { valid: boolean; sanitized: string; error?: string } {
    const sanitized = this.sanitizeEmail(email);
    const valid = this.isValidEmail(sanitized);
    return {
      valid,
      sanitized,
      error: valid ? undefined : 'Invalid email format'
    };
  }

  validatePhone(phone: string): { valid: boolean; sanitized: string; error?: string } {
    const sanitized = this.normalizePhone(phone);
    const valid = this.isValidPhone(sanitized);
    return {
      valid,
      sanitized,
      error: valid ? undefined : 'Invalid phone format'
    };
  }
}

export const crmValidationService = CRMValidationService.getInstance();
