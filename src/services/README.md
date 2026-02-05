# Services Directory

> API calls and business logic for the Iverton AI Dashboard

## Overview

This directory contains all service files that handle:
- API communication with the backend
- Business logic
- External integrations
- Data transformation

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Components / Hooks                        │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Services Layer                            │
│  crmService, emailMarketingService, adPlatformService, etc. │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    API Client (api.ts)                       │
│  Axios with interceptors for auth, error handling           │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend API                               │
│  /api/* endpoints via nginx proxy                           │
└─────────────────────────────────────────────────────────────┘
```

## Service Categories

### Core Infrastructure

| Service | Purpose |
|---------|---------|
| `api.ts` | Axios client configuration, interceptors |
| `customAuth.ts` | Authentication (login, logout, token refresh) |
| `storage.ts` | localStorage management |
| `cache.ts` | Request caching |

### Feature Services

| Service | Feature | Key Functions |
|---------|---------|---------------|
| `crmService.ts` | CRM | getContacts, createContact, updateContact, getDeals |
| `emailMarketingService.ts` | Email | getCampaigns, sendCampaign, getSubscribers |
| `adPlatformService.ts` | Ads | getCampaigns, createAd, getMetrics |
| `adCreationService.ts` | Ads | createAd, generateCopy, uploadCreative |
| `financialService.ts` | Financial | getInvoices, getExpenses, getReports |
| `clientPortalService.ts` | Portal | getPortalConfig, updateBranding |
| `knowledgeBaseService.ts` | KB | getArticles, createArticle, searchArticles |
| `landingPageService.ts` | Pages | getPages, savePage, publishPage |
| `socialMediaService.ts` | Social | getPosts, createPost, getAnalytics |
| `analyticsService.ts` | Analytics | trackEvent, getMetrics |
| `contentApprovalService.ts` | Content | submitForApproval, approve, reject |
| `automationService.ts` | Automation | getWorkflows, createWorkflow, runWorkflow |

### File Services

| Service | Purpose |
|---------|---------|
| `fileUploadService.ts` | File upload handling |
| `fileStorageService.ts` | File storage (Supabase) |
| `fileSharingService.ts` | File sharing permissions |

### Export Services

| Service | Purpose |
|---------|---------|
| `exportService.ts` | Data export (CSV, PDF) |
| `dataExport.ts` | Advanced export options |
| `csvExport.ts` | CSV generation utility |

### Integration Services

| Service | Purpose |
|---------|---------|
| `n8nService.ts` | N8N workflow integration |
| `realTimeService.ts` | WebSocket/real-time updates |
| `openaiService.ts` | OpenAI/ChatGPT integration |

### Security Services

| Service | Purpose |
|---------|---------|
| `csrfService.ts` | CSRF token management |
| `securityHeadersService.ts` | Security headers |

### Utility Services

| Service | Purpose |
|---------|---------|
| `notificationService.ts` | Push notifications |
| `alertService.ts` | Alert management |
| `permissionService.ts` | RBAC permissions |
| `themeService.ts` | Theme management |
| `bulkOperationsService.ts` | Bulk actions |
| `dragDropService.ts` | Drag/drop operations |
| `customViewsService.ts` | Custom view management |

## Service Pattern

All services follow this consistent pattern:

```typescript
import { apiClient, ENDPOINTS } from './api';
import type { MyType, CreateMyType, UpdateMyType } from '@/types';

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
  update: async (id: string, data: UpdateMyType): Promise<MyType> => {
    const response = await apiClient.put(`${ENDPOINTS.MY_RESOURCE}/${id}`, data);
    return response.data;
  },

  // DELETE
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`${ENDPOINTS.MY_RESOURCE}/${id}`);
  },

  // Custom operations
  search: async (query: string): Promise<MyType[]> => {
    const response = await apiClient.get(ENDPOINTS.MY_RESOURCE, {
      params: { search: query }
    });
    return response.data;
  },
};
```

## API Client Configuration

```typescript
// api.ts
import axios from 'axios';

const API_BASE_URL = '/api';  // Proxied via nginx

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor - adds auth token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handles 401
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized
    }
    return Promise.reject(error);
  }
);
```

## Endpoint Constants

All endpoints are defined in `api.ts`:

```typescript
export const ENDPOINTS = {
  // Auth
  AUTH_LOGIN: '/auth/login',
  AUTH_LOGOUT: '/auth/logout',
  AUTH_REFRESH: '/auth/refresh',

  // CRM
  CRM_CONTACTS: '/crm/contacts',
  CRM_DEALS: '/crm/deals',
  CRM_ACTIVITIES: '/crm/activities',

  // Email Marketing
  EMAIL_CAMPAIGNS: '/email/campaigns',
  EMAIL_SUBSCRIBERS: '/email/subscribers',
  EMAIL_TEMPLATES: '/email/templates',

  // Ad Campaigns
  AD_CAMPAIGNS: '/ads/campaigns',
  AD_CREATIVES: '/ads/creatives',
  AD_METRICS: '/ads/metrics',

  // ... 150+ more endpoints
};
```

## Usage in Hooks

```typescript
// hooks/useApiData.ts
import { useState, useEffect } from 'react';

export function useApiData<T>(
  apiFn: () => Promise<T>,
  deps: any[] = []
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const result = await apiFn();
        setData(result);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, deps);

  return { data, loading, error };
}

// Usage in component
const { data: contacts, loading } = useApiData(
  () => crmService.getContacts(),
  []
);
```

## Error Handling

```typescript
// Service with error handling
export const myService = {
  getData: async (): Promise<MyType[]> => {
    try {
      const response = await apiClient.get(ENDPOINTS.MY_DATA);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        // Handle specific HTTP errors
        if (error.response?.status === 404) {
          return [];
        }
        throw new Error(error.response?.data?.message || 'Request failed');
      }
      throw error;
    }
  },
};
```

## File Sizes

Large services that may benefit from splitting in future:
- `emailMarketingService.ts` - 46KB
- `clientPortalService.ts` - 28KB
- `financialService.ts` - 23KB

## Best Practices

1. **Keep services stateless** - No internal state, use stores
2. **Return typed data** - Always specify return types
3. **Handle errors** - Catch and transform errors appropriately
4. **Use endpoint constants** - Never hardcode URLs
5. **Transform data** - Services can transform API responses

## Related Files

- **API Config**: `/config/api.ts` - Endpoint definitions
- **Types**: `/types/*.ts` - Type definitions
- **Hooks**: `/hooks/useApiData.ts` - Data fetching hook
- **Stores**: `/stores/*.ts` - State management
