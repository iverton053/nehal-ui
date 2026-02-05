# Service Map

> Complete reference of all service files in the application

## Quick Import Reference

```typescript
// API Client
import { apiClient, ENDPOINTS } from '@/services/api';

// Feature services
import { crmService } from '@/services/crmService';
import { emailMarketingService } from '@/services/emailMarketingService';
import { adPlatformService } from '@/services/adPlatformService';
// ... etc
```

## Service Categories

### Core Infrastructure

| Service | File | Purpose |
|---------|------|---------|
| API Client | `api.ts` | Axios client, interceptors, endpoints |
| Custom Auth | `customAuth.ts` | Authentication (login, logout, refresh) |
| Storage | `storage.ts` | localStorage management |
| Cache | `cache.ts` | Request caching |
| CSRF | `csrfService.ts` | CSRF token management |
| Security Headers | `securityHeadersService.ts` | Security headers |
| Secure API | `secureApiService.ts` | Secure API wrapper |

### CRM Services

| Service | File | Purpose |
|---------|------|---------|
| CRM Service | `crmService.ts` | Contacts, deals, activities |
| CRM Email Integration | `crmEmailIntegrationService.ts` | Email-CRM sync |

### Marketing Services

| Service | File | Purpose |
|---------|------|---------|
| Email Marketing | `emailMarketingService.ts` | Campaigns, subscribers, templates |
| Email Delivery | `emailDeliveryService.ts` | Email sending, delivery tracking |
| Ad Platform | `adPlatformService.ts` | Ad platform integration |
| Ad Creation | `adCreationService.ts` | Ad creative generation |
| Social Media | (in stores) | Social posting, scheduling |

### Content Services

| Service | File | Purpose |
|---------|------|---------|
| Knowledge Base | `knowledgeBaseService.ts` | KB articles, folders |
| Landing Page | `landingPageService.ts` | Landing page CRUD |
| Workflow Builder | `workflowBuilderService.ts` | Workflow templates |

### Client Services

| Service | File | Purpose |
|---------|------|---------|
| Client API | `clientApiService.ts` | Client data API |
| Client Portal | `clientPortalService.ts` | Portal management |
| Onboarding | `onboardingService.ts` | Client onboarding flows |

### Financial Services

| Service | File | Purpose |
|---------|------|---------|
| Financial | `financialService.ts` | Invoices, expenses, budgets |
| Financial API | `financialApiService.ts` | Financial API calls |
| Profitability API | `profitabilityApiService.ts` | P&L tracking |

### Analytics & Reporting

| Service | File | Purpose |
|---------|------|---------|
| Analytics | `analytics.ts` | Event tracking |
| Predictive | `predictiveService.ts` | ML predictions |
| Reports | `reportsService.ts` | Report generation |
| Data Tracking | `dataTracking.ts` | Data tracking |
| ML Service | `mlService.ts` | Machine learning |

### File & Export Services

| Service | File | Purpose |
|---------|------|---------|
| File Upload | `fileUploadService.ts` | File upload handling |
| File Storage | `fileStorageService.ts` | Supabase storage |
| File Sharing | `fileSharingService.ts` | File sharing |
| Export Service | `exportService.ts` | Data export (CSV, PDF) |
| Data Export | `dataExport.ts` | Advanced export |
| Campaign Export | `campaignExportService.ts` | Campaign data export |
| SEO Audit Export | `seoAuditExportService.ts` | SEO report export |

### Notification Services

| Service | File | Purpose |
|---------|------|---------|
| Notification | `notificationService.ts` | Push notifications |
| Advanced Notification | `advancedNotificationService.ts` | Advanced notifications |
| Alert Service | `alertService.ts` | Alert management |
| Assignment Notification | `assignmentNotificationService.ts` | Task assignment alerts |

### Integration Services

| Service | File | Purpose |
|---------|------|---------|
| N8N Service | `n8nService.ts` | N8N workflow integration |
| OpenAI Service | `openaiService.ts` | OpenAI/ChatGPT integration |
| Real-Time | `realTimeService.ts` | WebSocket/real-time |

### Team & Permission Services

| Service | File | Purpose |
|---------|------|---------|
| Team Service | `teamService.ts` | Team management |
| Permission Service | `permissionService.ts` | RBAC permissions |
| Permissions | `permissions.ts` | Permission utilities |
| User Role | `userRoleService.ts` | Role management |
| Agency Auth | `agencyAuth.ts` | Agency authentication |

### Settings Services

| Service | File | Purpose |
|---------|------|---------|
| Settings API | `settingsApiService.ts` | Settings API calls |
| Settings Validation | `settingsValidationService.ts` | Settings validation |
| AI Hub Settings | `aiHubSettingsManager.ts` | AI settings |
| Theme Service | `themeService.ts` | Theme management |

### Utility Services

| Service | File | Purpose |
|---------|------|---------|
| Bulk Operations | `bulkOperationsService.ts` | Bulk actions |
| Drag Drop | `dragDropService.ts` | Drag/drop operations |
| Custom Views | `customViewsService.ts` | View management |
| Keyboard Shortcuts | `keyboardShortcutsService.ts` | Shortcut handling |
| Overview | `overviewService.ts` | Dashboard overview |
| Platform Health | `platformHealthService.ts` | System health |
| Time Tracking | `timeTrackingService.ts` | Time tracking |
| Project Automation | `projectAutomationService.ts` | Project automation |
| Backup | `backupService.ts` | Data backup |
| Migration | `migration.ts` | Data migration |
| Widget Data | `widgetDataPopulation.ts` | Widget data |

## Service by Feature Matrix

| Feature | Primary Service | Supporting Services |
|---------|-----------------|---------------------|
| Authentication | `customAuth.ts` | `agencyAuth.ts`, `secureApiService.ts` |
| CRM | `crmService.ts` | `crmEmailIntegrationService.ts` |
| Email Marketing | `emailMarketingService.ts` | `emailDeliveryService.ts` |
| Ad Campaigns | `adPlatformService.ts` | `adCreationService.ts` |
| Analytics | `analytics.ts` | `predictiveService.ts`, `mlService.ts` |
| Content | `knowledgeBaseService.ts` | `landingPageService.ts` |
| Files | `fileStorageService.ts` | `fileUploadService.ts`, `fileSharingService.ts` |
| Export | `exportService.ts` | `dataExport.ts`, `campaignExportService.ts` |
| Notifications | `notificationService.ts` | `advancedNotificationService.ts`, `alertService.ts` |
| Integrations | `n8nService.ts` | `openaiService.ts`, `realTimeService.ts` |
| Team | `teamService.ts` | `permissionService.ts`, `userRoleService.ts` |
| Settings | `settingsApiService.ts` | `themeService.ts`, `settingsValidationService.ts` |

## Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    Components / Hooks                            │
│  (UI layer - calls services via hooks)                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Feature Services                              │
│  crmService, emailMarketingService, adPlatformService, etc.     │
│  - Business logic                                                │
│  - Data transformation                                           │
│  - Error handling                                                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    API Client (api.ts)                           │
│  - Axios configuration                                           │
│  - Request interceptors (auth token)                             │
│  - Response interceptors (error handling)                        │
│  - Endpoint constants                                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Backend API                                   │
│  /api/* endpoints via nginx proxy                               │
└─────────────────────────────────────────────────────────────────┘
```

## Service Pattern

```typescript
// Standard service structure
import { apiClient, ENDPOINTS } from './api';
import type { MyType, CreateMyType } from '@/types';

export const myService = {
  // GET all
  getAll: async (): Promise<MyType[]> => {
    const response = await apiClient.get(ENDPOINTS.MY_RESOURCE);
    return response.data;
  },

  // GET one
  getById: async (id: string): Promise<MyType> => {
    const response = await apiClient.get(`${ENDPOINTS.MY_RESOURCE}/${id}`);
    return response.data;
  },

  // POST create
  create: async (data: CreateMyType): Promise<MyType> => {
    const response = await apiClient.post(ENDPOINTS.MY_RESOURCE, data);
    return response.data;
  },

  // PUT update
  update: async (id: string, data: Partial<MyType>): Promise<MyType> => {
    const response = await apiClient.put(
      `${ENDPOINTS.MY_RESOURCE}/${id}`,
      data
    );
    return response.data;
  },

  // DELETE
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`${ENDPOINTS.MY_RESOURCE}/${id}`);
  },
};
```

## File Sizes Reference

Large services (may need splitting in future):
- `emailMarketingService.ts` - 46KB
- `clientPortalService.ts` - 28KB
- `financialService.ts` - 23KB

## Related Files

- **API Config**: `/config/api.ts` - Additional endpoints
- **Types**: `/types/*.ts` - Type definitions
- **Hooks**: `/hooks/*.ts` - Data fetching hooks
- **Stores**: `/stores/*.ts` - State management
