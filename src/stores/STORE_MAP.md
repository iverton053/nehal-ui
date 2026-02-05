# Store Map

> Complete reference of all Zustand stores in the application

## Quick Import Reference

```typescript
// Core stores (exported from index.ts)
import {
  useUserStore,
  useAppStore,
  useWidgetStore,
  useHistoryStore,
  useSettingsStore,
  useAutomationHubStore,
  useAgencyStore,
  useClientPortalStore,
  useFinancialStore,
  useOverviewStore
} from '@/stores';

// Feature stores (import directly)
import { useCrmStore } from '@/stores/crmStore';
import { useEmailMarketingStore } from '@/stores/emailMarketingStore';
import { useAdCampaignStore } from '@/stores/adCampaignStore';
// ... etc
```

## Store Categories

### Core Application

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| App Store | `appStore.ts` | Global app state | `sidebarCollapsed`, `loading`, `errors`, `activeSection` |
| User Store | `userStore.ts` | User profile | `user`, `preferences`, `isAuthenticated` |
| Custom Auth | `customAuthStore.ts` | Authentication | `token`, `refreshToken`, `user` |
| Notification | `notificationStore.ts` | Toast notifications | `notifications`, `add`, `remove` |

### Client & Agency

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| Comprehensive Client | `comprehensiveClientStore.ts` | Multi-client mgmt | `clients`, `activeClient`, `clientMetrics` |
| Agency | `agencyStore.ts` | Agency management | `agency`, `team`, `clients` |
| Client Portal | `clientPortalStore.ts` | Client portals | `portals`, `activePortal`, `branding` |

### CRM & Sales

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| CRM | `crmStore.ts` | CRM data | `contacts`, `deals`, `activities`, `pipelines` |
| Social Lead | `socialLeadStore.ts` | Social leads | `leads`, `sources`, `scoring` |

### Marketing

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| Email Marketing | `emailMarketingStore.ts` | Email campaigns | `campaigns`, `subscribers`, `templates`, `segments` |
| Ad Campaign | `adCampaignStore.ts` | Ad campaigns | `campaigns`, `adSets`, `ads`, `metrics` |
| Social Media | `socialMediaStore.ts` | Social posts | `posts`, `scheduled`, `analytics` |

### Content

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| Content Approval | `contentApprovalStore.ts` | Approval workflows | `items`, `workflows`, `approvers` |
| Knowledge Base | `knowledgeBaseStore.ts` | KB articles | `articles`, `folders`, `categories` |
| Landing Page | `landingPageBuilderStore.ts` | Landing pages | `pages`, `blocks`, `templates` |
| Brand Assets | `brandAssetsStore.ts` | Brand assets | `assets`, `folders`, `guidelines` |

### Automation

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| Automation Hub | `automationHubStore.ts` | Automation workflows | `workflows`, `triggers`, `actions` |
| Automation | `automationStore.ts` | Automation rules | `rules`, `executions` |

### Financial

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| Financial | `financialStore.ts` | Financial data | `invoices`, `expenses`, `budgets` |
| Financial New | `financialStoreNew.ts` | Updated financial | `transactions`, `reports` |
| Profitability | `profitabilityStore.ts` | P&L tracking | `revenue`, `costs`, `margins` |
| API Cost | `apiCostStore.ts` | API usage costs | `usage`, `costs`, `limits` |

### Dashboard & UI

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| Overview | `overviewStore.ts` | Dashboard metrics | `metrics`, `widgets`, `dateRange` |
| Widget | `widgetStore.ts` | Widget config | `widgets`, `layout`, `visibility` |
| Widget Defaults | `widgetDefaultsStore.ts` | Default configs | `defaults`, `presets` |
| Theme | `themeStore.ts` | Theme settings | `mode`, `colors`, `customizations` |
| Settings | `settingsStore.ts` | User settings | `preferences`, `notifications`, `privacy` |

### Collaboration

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| Communication | `communicationStore.ts` | Internal chat | `messages`, `channels`, `threads` |
| Team Management | `teamManagementStore.ts` | Team data | `members`, `roles`, `permissions` |
| Notes | `notesStore.ts` | Notes | `notes`, `folders`, `tags` |
| File Manager | `fileManagerStore.ts` | File storage | `files`, `folders`, `uploads` |

### Analytics & History

| Store | File | Purpose | Key State |
|-------|------|---------|-----------|
| History | `historyStore.ts` | Action history | `actions`, `undo`, `redo` |
| Predictive Analytics | `predictiveAnalyticsStore.ts` | ML predictions | `predictions`, `models`, `insights` |

## Store by Feature Matrix

| Feature | Primary Store | Supporting Stores |
|---------|--------------|-------------------|
| Dashboard | `overviewStore` | `widgetStore`, `appStore` |
| CRM | `crmStore` | `comprehensiveClientStore` |
| Email Marketing | `emailMarketingStore` | `contentApprovalStore` |
| Ad Campaigns | `adCampaignStore` | `apiCostStore` |
| Social Media | `socialMediaStore` | `socialLeadStore` |
| Financial | `financialStore` | `profitabilityStore` |
| Clients | `comprehensiveClientStore` | `clientPortalStore` |
| Content | `contentApprovalStore` | `brandAssetsStore`, `knowledgeBaseStore` |
| Automation | `automationHubStore` | `automationStore` |
| Settings | `settingsStore` | `themeStore`, `userStore` |
| Team | `teamManagementStore` | `agencyStore` |

## Store Interconnections

```
┌──────────────────────────────────────────────────────────────────┐
│                         appStore                                  │
│  (Global state: sidebar, loading, errors, activeSection)         │
└──────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
     ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
     │  userStore  │   │ themeStore  │   │ settingsStore │
     │  (Profile)  │   │  (Theme)    │   │  (Prefs)    │
     └─────────────┘   └─────────────┘   └─────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────┐
│               comprehensiveClientStore                            │
│  (Active client context - syncs to feature stores)               │
└──────────────────────────────────────────────────────────────────┘
              │
    ┌─────────┼─────────┬─────────┬─────────┐
    ▼         ▼         ▼         ▼         ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│crmStore│ │email-  │ │adCam-  │ │finan-  │ │social- │
│        │ │Marketing│ │paign-  │ │cialStore│ │MediaStore│
│        │ │Store   │ │Store   │ │        │ │        │
└────────┘ └────────┘ └────────┘ └────────┘ └────────┘
```

## File Sizes Reference

Large stores (may need optimization in future):
- `emailMarketingStore.ts` - 44KB
- `contentApprovalStore.ts` - 44KB
- `brandAssetsStore.ts` - 44KB
- `comprehensiveClientStore.ts` - 37KB
- `predictiveAnalyticsStore.ts` - 30KB
- `landingPageBuilderStore.ts` - 29KB
- `historyStore.ts` - 25KB
- `settingsStore.ts` - 24KB
- `notesStore.ts` - 24KB
- `fileManagerStore.ts` - 24KB
