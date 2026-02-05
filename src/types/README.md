# Types Directory

> TypeScript type definitions for the Iverton AI Dashboard

## Overview

This directory contains all shared TypeScript interfaces, types, and enums used across the application.

## Type Files

| File | Purpose | Key Types |
|------|---------|-----------|
| `index.ts` | Core shared types | User, Client, BaseEntity |
| `auth.ts` | Authentication | AuthUser, AuthToken, LoginCredentials |
| `crm.ts` | CRM types | Contact, Deal, Activity, Pipeline |
| `email.ts` | Email marketing | EmailCampaign, Subscriber, Template |
| `campaigns.ts` | Ad campaigns | Campaign, AdCreative, AdMetrics |
| `analytics.ts` | Analytics | Metric, Report, DateRange |
| `financial.ts` | Financial | Invoice, Expense, Budget |
| `client.ts` | Client management | Client, ClientSettings |
| `notifications.ts` | Notifications | Notification, NotificationType |
| `knowledgeBase.ts` | Knowledge base | Article, Folder, Category |
| `landingPage.ts` | Landing pages | LandingPage, Block, Template |
| `storage.ts` | Storage keys | StorageKeys enum |

## Type Patterns

### Base Entity Pattern

```typescript
// All entities extend this base
interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

interface Contact extends BaseEntity {
  firstName: string;
  lastName: string;
  email: string;
  // ...
}
```

### Discriminated Unions

```typescript
type NotificationType = 'success' | 'error' | 'warning' | 'info';

interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  duration?: number;
}
```

### Create/Update Types

```typescript
// Full entity
interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

// For creating (no id, timestamps)
type CreateContact = Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>;

// For updating (all optional except id)
type UpdateContact = Partial<CreateContact> & { id: string };
```

### API Response Types

```typescript
interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Usage
type GetContactsResponse = PaginatedResponse<Contact>;
type GetContactResponse = ApiResponse<Contact>;
```

## Key Type Definitions

### User & Auth

```typescript
// types/auth.ts
interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  permissions: Permission[];
  avatar?: string;
}

type UserRole = 'admin' | 'manager' | 'user' | 'viewer';

interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}
```

### CRM Types

```typescript
// types/crm.ts
interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  position?: string;
  leadScore: number;
  status: ContactStatus;
  tags: string[];
  customFields: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

type ContactStatus = 'lead' | 'prospect' | 'customer' | 'churned';

interface Deal {
  id: string;
  title: string;
  value: number;
  currency: string;
  stage: string;
  probability: number;
  contactId: string;
  expectedCloseDate: string;
  createdAt: string;
  updatedAt: string;
}

interface Activity {
  id: string;
  type: ActivityType;
  description: string;
  contactId?: string;
  dealId?: string;
  scheduledAt?: string;
  completedAt?: string;
  createdAt: string;
}

type ActivityType = 'call' | 'email' | 'meeting' | 'task' | 'note';
```

### Email Marketing

```typescript
// types/email.ts
interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  previewText?: string;
  content: string;
  templateId?: string;
  status: CampaignStatus;
  scheduledAt?: string;
  sentAt?: string;
  stats: EmailStats;
  createdAt: string;
  updatedAt: string;
}

type CampaignStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused';

interface EmailStats {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  unsubscribed: number;
}

interface Subscriber {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  status: SubscriberStatus;
  lists: string[];
  tags: string[];
  customFields: Record<string, any>;
  subscribedAt: string;
  unsubscribedAt?: string;
}

type SubscriberStatus = 'subscribed' | 'unsubscribed' | 'bounced' | 'complained';
```

### Storage Keys

```typescript
// types/storage.ts
export enum StorageKeys {
  // Auth
  AUTH_TOKEN = 'auth_token',
  USER_DATA = 'user_data',

  // App State
  SIDEBAR_COLLAPSED = 'sidebar_collapsed',
  ACTIVE_CLIENT = 'active_client',
  THEME = 'theme',

  // Feature State
  CRM_DATA = 'crm_data',
  EMAIL_CAMPAIGNS = 'email_campaigns',
  AD_CAMPAIGNS = 'ad_campaigns',
  SETTINGS = 'user_settings',

  // Preferences
  DASHBOARD_LAYOUT = 'dashboard_layout',
  TABLE_PREFERENCES = 'table_preferences',
}
```

## Usage

### Importing Types

```typescript
// Import specific types
import type { Contact, Deal } from '@/types/crm';
import type { EmailCampaign } from '@/types/email';

// Import from index (re-exports)
import type { User, Client } from '@/types';
```

### Type Guards

```typescript
function isContact(entity: Contact | Deal): entity is Contact {
  return 'email' in entity;
}

function assertNotNull<T>(value: T | null | undefined): asserts value is T {
  if (value === null || value === undefined) {
    throw new Error('Value is null or undefined');
  }
}
```

### Generic Types

```typescript
// Utility types used across the app
type Nullable<T> = T | null;
type Optional<T> = T | undefined;
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
```

## Best Practices

1. **Export `type` not values** - Use `export type` for interfaces
2. **Group related types** - Keep related types in same file
3. **Use descriptive names** - Clear, self-documenting names
4. **Document complex types** - Add JSDoc comments
5. **Avoid `any`** - Use `unknown` or proper typing
6. **Prefer interfaces** - Use interfaces over type aliases for objects

## Related Files

- **Services**: `/services/*.ts` - Use these types for API calls
- **Stores**: `/stores/*.ts` - State types
- **Components**: `/components/` - Props types
