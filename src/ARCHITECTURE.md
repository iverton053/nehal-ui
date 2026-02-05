# Iverton AI Dashboard - Architecture Documentation

> This document provides a complete map of the codebase structure for easy navigation and understanding.

## Quick Reference

| Directory | Purpose | Key Files |
|-----------|---------|-----------|
| `/components` | All UI components | Dashboard.tsx, feature folders |
| `/stores` | Zustand state management | 31 store files |
| `/services` | API calls & business logic | 70+ service files |
| `/hooks` | Custom React hooks | 30+ hook files |
| `/types` | TypeScript definitions | Feature-specific types |
| `/pages` | Route-level pages | 8 page components |
| `/contexts` | React Context providers | Security, Toast |
| `/config` | Configuration files | API endpoints, integrations |
| `/utils` | Helper functions | Validation, constants |

---

## Directory Structure Overview

```
src/
├── ARCHITECTURE.md          # This file
├── App.tsx                  # Main application entry
├── main.tsx                 # React DOM entry point
├── index.css                # Global styles + Tailwind
├── vite-env.d.ts            # Vite type declarations
│
├── components/              # UI Components (see COMPONENTS section)
├── stores/                  # State Management (see STORES section)
├── services/                # API & Business Logic (see SERVICES section)
├── hooks/                   # Custom Hooks (see HOOKS section)
├── types/                   # TypeScript Types (see TYPES section)
├── pages/                   # Route Pages (see PAGES section)
├── contexts/                # Context Providers (see CONTEXTS section)
├── config/                  # Configuration (see CONFIG section)
├── utils/                   # Utilities (see UTILS section)
├── lib/                     # External Library Setup
├── data/                    # Mock Data & Templates
├── styles/                  # Additional Styles
├── tests/                   # Test Files
└── assets/                  # Static Assets
```

---

## COMPONENTS

### Organization Pattern
Components follow a **feature-based structure** with shared UI components in `common/` and `ui/`.

### Component Categories

#### 1. Core Dashboard
| File | Purpose | Size |
|------|---------|------|
| `Dashboard.tsx` | Main dashboard container, section switching | Large |
| `AdCampaignManager.tsx` | Ad campaign management | Large |
| `CRMManager.tsx` | CRM contacts & deals | Large |
| `EnhancedCRMManager.tsx` | Advanced CRM features | Large |

#### 2. Feature Directories

##### Ad Campaigns (`/ad-campaign/`)
```
ad-campaign/
├── ABTestingManager.tsx        # A/B test management
├── AdCredentialsManager.tsx    # Platform credentials
├── AudienceSegmentBuilder.tsx  # Audience segments
├── AudienceTargeting.tsx       # Targeting options
├── AutomatedOptimization.tsx   # Auto-optimization rules
├── CampaignAnalytics.tsx       # Campaign metrics
├── CampaignAutomationPanel.tsx # Automation controls
├── CampaignCreationWizard.tsx  # Campaign creation flow
├── ConnectedAdAccounts.tsx     # Connected accounts
├── CostTrackingDashboard.tsx   # Cost & budget tracking
├── DaypartingCalendar.tsx      # Time-based scheduling
├── EnhancedAdCampaignManager.tsx # Enhanced manager
├── RealVsPlannedMetrics.tsx    # Performance vs plan
└── ScheduledReports.tsx        # Report scheduling
```

##### Email Marketing (`/email-marketing/`)
```
email-marketing/
├── EmailMarketingDashboard.tsx  # Main dashboard
├── EmailCampaignManager.tsx     # Campaign management
├── EmailCampaignBuilder.tsx     # Campaign builder
├── EmailCampaignStats.tsx       # Campaign statistics
├── EmailTemplateEditor.tsx      # Template editing
├── EmailTemplateLibrary.tsx     # Template library
├── EmailAnalyticsDashboard.tsx  # Analytics
├── SubscriberManager.tsx        # Subscriber management
├── SubscriberImportWizard.tsx   # Bulk import
├── SubscriberSegments.tsx       # Segmentation
├── EmailAutomationBuilder.tsx   # Automation flows
├── EmailAutomationTemplates.tsx # Automation templates
├── ABTestingPanel.tsx           # A/B testing
├── AIABTestingCampaign.tsx      # AI-powered A/B
├── AIEmailGenerator.tsx         # AI content generation
├── DeliverabilityMonitor.tsx    # Deliverability tracking
├── UnsubscribeManager.tsx       # Unsubscribe handling
├── SendingProfileManager.tsx    # Sending profiles
├── DomainVerification.tsx       # Domain setup
├── EmailScheduler.tsx           # Scheduling
└── EmailPerformanceOptimizer.tsx # Performance optimization
```

##### CRM (`/crm/`)
```
crm/
├── ActivityTimeline.tsx    # Activity history
├── ContactForm.tsx         # Contact add/edit
├── CustomFields.tsx        # Custom field config
├── DealForm.tsx            # Deal add/edit
├── DealsKanban.tsx         # Kanban board
├── EmailHistory.tsx        # Email thread history
├── EnhancedContactsTable.tsx # Advanced contacts table
├── ImportContacts.tsx      # Contact import
├── LeadScoringConfig.tsx   # Lead scoring rules
├── PipelineManager.tsx     # Pipeline management
└── TaskManager.tsx         # Task management
```

##### Analytics (`/analytics/`)
```
analytics/
├── AnalyticsDashboard.tsx      # Main analytics
├── ReportBuilder.tsx           # Custom reports
├── AnalyticsToolsMenu.tsx      # Tools dropdown
├── tools/
│   ├── ROICalculator.tsx       # ROI calculation
│   ├── CompetitorAnalysis.tsx  # Competitor tracking
│   └── TrendAnalysis.tsx       # Trend analysis
└── README.md
```

##### Social Media (`/social-media/`)
```
social-media/
├── SocialMediaDashboard.tsx    # Main dashboard
├── PostCreator.tsx             # Post creation
├── PostScheduler.tsx           # Scheduling
├── SocialAnalytics.tsx         # Analytics
├── SocialAccountManager.tsx    # Account management
├── SocialInbox.tsx             # Unified inbox
├── ContentCalendar.tsx         # Content calendar
└── HashtagManager.tsx          # Hashtag tools
```

##### Content Generation (`/content-generation/`)
```
content-generation/
├── BlogPostGenerator.tsx         # Blog post AI
├── AdCopyGenerator.tsx           # Ad copy AI
├── AIScriptGenerator.tsx         # Script generation
├── LandingPageCopyGenerator.tsx  # Landing page copy
├── ContentRepurposer.tsx         # Content repurposing
└── ContentGeneratorHub.tsx       # Hub for all generators
```

##### Content Approval (`/content-approval/`)
```
content-approval/
├── ContentApprovalApp.tsx      # Main approval app
├── ApprovalWorkflow.tsx        # Workflow config
├── ApprovalQueue.tsx           # Pending items
├── ApprovalHistory.tsx         # History log
└── ApprovalSettings.tsx        # Settings
```

##### Automation (`/automation/`)
```
automation/
├── AutomationHub.tsx           # Main hub
├── AutomationWorkflowBuilder.tsx # Visual builder
├── WorkflowTemplates.tsx       # Pre-built templates
├── TriggerManager.tsx          # Trigger config
└── AutomationHistory.tsx       # Execution history
```

##### SEO (`/seo/`)
```
seo/
├── SEODashboard.tsx            # Main dashboard
├── tools/
│   ├── KeywordResearchTool.tsx # Keyword research
│   ├── SEOAuditTool.tsx        # Site audit
│   └── BacklinkChecker.tsx     # Backlink analysis
└── README.md
```

##### Financial (`/financial/`)
```
financial/
├── FinancialDashboard.tsx      # Main dashboard
├── InvoiceManager.tsx          # Invoices
├── ExpenseTracker.tsx          # Expenses
├── BudgetPlanner.tsx           # Budgets
├── FinancialReports.tsx        # Reports
└── ProfitabilityTracker.tsx    # P&L tracking
```

##### Client Management (`/client/`)
```
client/
├── ClientsList.tsx             # Client list
├── AddClientForm.tsx           # Add client
├── EditClientModal.tsx         # Edit client
├── ClientDetails.tsx           # Client details
└── ClientDashboard.tsx         # Per-client view
```

##### Client Portal (`/client-portal/`)
```
client-portal/
├── ClientPortalApp.tsx         # Portal app
├── ClientPortalDashboard.tsx   # Portal dashboard
├── ClientPortalEditor.tsx      # Customization
├── ClientPortalSettings.tsx    # Settings
└── WhiteLabelConfig.tsx        # White-label
```

##### Client Onboarding (`/client-onboarding/`)
```
client-onboarding/
├── OnboardingWizard.tsx        # Onboarding flow
├── OnboardingProgress.tsx      # Progress tracking
├── OnboardingTasks.tsx         # Task checklist
└── OnboardingTemplates.tsx     # Templates
```

##### Landing Page Builder (`/landing-page-builder/`)
```
landing-page-builder/
├── LandingPageBuilder.tsx      # Main builder
├── blocks/                     # Page blocks
│   ├── HeroBlock.tsx
│   ├── FeaturesBlock.tsx
│   ├── TestimonialsBlock.tsx
│   ├── CTABlock.tsx
│   └── ...more blocks
├── editors/                    # Block editors
├── preview/                    # Preview components
├── shared/                     # Shared utilities
└── README.md
```

##### Brand Assets (`/brand-assets/`)
```
brand-assets/
├── BrandAssetsLibrary.tsx      # Asset library
├── AssetUploader.tsx           # Upload UI
├── AssetOrganizer.tsx          # Organization
├── BrandGuidelines.tsx         # Guidelines
└── AssetSearch.tsx             # Search
```

##### Knowledge Base (`/knowledge-base/`)
```
knowledge-base/
├── KnowledgeBasePage.tsx       # Main page
├── ArticleEditor.tsx           # Article editor
├── ArticleList.tsx             # Article listing
├── ArticleViewer.tsx           # Article view
├── FolderSidebar.tsx           # Folder navigation
├── KnowledgeBaseAnalytics.tsx  # Analytics
└── index.ts                    # Barrel exports
```

##### Team & Agency (`/team/`, `/agency/`)
```
team/
├── TeamDashboard.tsx           # Team overview
├── TeamMemberCard.tsx          # Member cards
├── TeamInvite.tsx              # Invitations
└── TeamPermissions.tsx         # Permissions

agency/
├── AgencyDashboard.tsx         # Agency overview
├── ClientAssignment.tsx        # Client assignment
└── AgencySettings.tsx          # Settings
```

##### Settings & Permissions (`/settings/`, `/permissions/`)
```
settings/
├── SettingsPage.tsx            # Main settings
├── ProfileSettings.tsx         # User profile
├── NotificationSettings.tsx    # Notifications
├── IntegrationSettings.tsx     # Integrations
├── SecuritySettings.tsx        # Security
└── BillingSettings.tsx         # Billing

permissions/
├── RoleManager.tsx             # Role management
├── PermissionMatrix.tsx        # Permission grid
└── AccessControl.tsx           # Access rules
```

##### Integrations (`/integrations/`)
```
integrations/
├── IntegrationsMarketplace.tsx # Marketplace
├── IntegrationCard.tsx         # Integration cards
├── IntegrationConfig.tsx       # Configuration
├── ConnectedIntegrations.tsx   # Connected list
└── IntegrationLogs.tsx         # Activity logs
```

##### Shared Components (`/common/`, `/ui/`)
```
common/
├── LoadingSpinner.tsx          # Loading indicator
├── ErrorDisplay.tsx            # Error messages
├── ErrorBoundary.tsx           # Error boundary
├── SectionErrorBoundary.tsx    # Section boundary
├── DashboardErrorBoundary.tsx  # Dashboard boundary
├── WidgetErrorBoundary.tsx     # Widget boundary
├── Toast.tsx                   # Toast notifications
├── ToastContainer.tsx          # Toast container
├── Breadcrumbs.tsx             # Breadcrumb nav
├── EmptyState.tsx              # Empty states
├── RippleButton.tsx            # Ripple effect button
├── SkeletonLoader.tsx          # Skeleton loading
├── SkeletonCard.tsx            # Card skeleton
├── SkeletonStats.tsx           # Stats skeleton
├── SkeletonTable.tsx           # Table skeleton
├── SkeletonChart.tsx           # Chart skeleton
├── UniversalSearch.tsx         # Global search
├── SortableTable.tsx           # Sortable table
├── Tooltip.tsx                 # Tooltips
├── AccessibleModal.tsx         # Accessible modal
└── SkipLink.tsx                # Skip navigation

ui/
├── Tabs.tsx                    # Tab component
├── KeyboardShortcutsHelp.tsx   # Shortcuts help
├── CustomViewsSelector.tsx     # View selector
├── ThemeCustomizer.tsx         # Theme editor
├── SettingsManager.tsx         # Settings UI
├── SmartLoadingStates.tsx      # Smart loading
└── EnhancedVisualHierarchy.tsx # Visual hierarchy
```

---

## STORES

### State Management: Zustand + localStorage Persistence

All stores follow this pattern:
```typescript
create<StoreType>()(
  subscribeWithSelector((set, get) => ({
    // State
    data: initialValue,

    // Actions
    setData: (value) => {
      set({ data: value });
      get().saveToStorage();
    },

    // Persistence
    loadFromStorage: () => {...},
    saveToStorage: () => {...}
  }))
);
```

### Store Directory Map

| Store | Purpose | Related Feature |
|-------|---------|-----------------|
| `appStore.ts` | Global app state (sidebar, loading, errors) | Core |
| `userStore.ts` | User profile, preferences, metrics | Auth |
| `customAuthStore.ts` | Custom authentication state | Auth |
| `notificationStore.ts` | Toast notifications | Core |
| `comprehensiveClientStore.ts` | Multi-client management | Clients |
| `adCampaignStore.ts` | Ad campaign state | Ad Campaigns |
| `emailMarketingStore.ts` | Email campaign data | Email Marketing |
| `crmStore.ts` | Contacts, deals, activities | CRM |
| `settingsStore.ts` | User settings | Settings |
| `contentApprovalStore.ts` | Content approval workflows | Content |
| `automationHubStore.ts` | Automation workflows | Automation |
| `communicationStore.ts` | Internal communication | Communication |
| `fileManagerStore.ts` | File management | Files |
| `historyStore.ts` | Action history tracking | Core |
| `notesStore.ts` | Notes management | Notes |
| `financialStore.ts` | Financial data | Financial |
| `overviewStore.ts` | Dashboard overview metrics | Dashboard |
| `predictiveAnalyticsStore.ts` | Predictive analytics | Analytics |
| `knowledgeBaseStore.ts` | Knowledge base content | Knowledge Base |
| `landingPageBuilderStore.ts` | Landing page state | Landing Pages |
| `brandAssetsStore.ts` | Brand asset library | Brand |
| `clientPortalStore.ts` | Client portal state | Client Portal |
| `agencyStore.ts` | Agency management | Agency |
| `teamManagementStore.ts` | Team data | Team |
| `widgetStore.ts` | Widget configurations | Dashboard |
| `themeStore.ts` | Theme settings | Theme |
| `profitabilityStore.ts` | Profitability tracking | Financial |
| `apiCostStore.ts` | API usage costs | Admin |
| `socialLeadStore.ts` | Social leads | Social |
| `socialMediaStore.ts` | Social media state | Social |

---

## SERVICES

### API Layer Architecture

```
HTTP Request Flow:
Component → Hook → Service → apiClient (Axios) → Backend API
```

### Service Directory Map

#### Core Services
| Service | Purpose |
|---------|---------|
| `api.ts` | Axios client configuration |
| `customAuth.ts` | Authentication service |
| `storage.ts` | localStorage management |
| `cache.ts` | Request caching |

#### Feature Services
| Service | Purpose | Feature |
|---------|---------|---------|
| `crmService.ts` | CRM operations | CRM |
| `emailMarketingService.ts` | Email campaigns | Email Marketing |
| `adPlatformService.ts` | Ad platform integration | Ad Campaigns |
| `adCreationService.ts` | Ad creation | Ad Campaigns |
| `financialService.ts` | Financial tracking | Financial |
| `clientPortalService.ts` | Client portals | Client Portal |
| `knowledgeBaseService.ts` | Knowledge base CRUD | Knowledge Base |
| `landingPageService.ts` | Landing pages | Landing Pages |
| `socialMediaService.ts` | Social media | Social |
| `analyticsService.ts` | Analytics events | Analytics |
| `contentApprovalService.ts` | Content approval | Content |
| `automationService.ts` | Automation workflows | Automation |

#### File Services
| Service | Purpose |
|---------|---------|
| `fileUploadService.ts` | File upload handling |
| `fileStorageService.ts` | File storage (Supabase) |
| `fileSharingService.ts` | File sharing |

#### Export Services
| Service | Purpose |
|---------|---------|
| `exportService.ts` | Data export (CSV, PDF) |
| `dataExport.ts` | Advanced export |
| `csvExport.ts` | CSV generation |

#### Integration Services
| Service | Purpose |
|---------|---------|
| `n8nService.ts` | N8N workflow integration |
| `realTimeService.ts` | WebSocket/real-time |
| `openaiService.ts` | OpenAI integration |

#### Security Services
| Service | Purpose |
|---------|---------|
| `csrfService.ts` | CSRF protection |
| `securityHeadersService.ts` | Security headers |

#### Other Services
| Service | Purpose |
|---------|---------|
| `notificationService.ts` | Notifications |
| `alertService.ts` | Alerts |
| `permissionService.ts` | RBAC |
| `themeService.ts` | Theme management |
| `bulkOperationsService.ts` | Bulk actions |
| `dragDropService.ts` | Drag/drop |
| `customViewsService.ts` | Custom views |

---

## HOOKS

### Custom Hooks Map

| Hook | Purpose |
|------|---------|
| `useApiData.ts` | Generic API data fetching with retry |
| `useEnhancedData.ts` | Advanced data fetching |
| `useDocuments.ts` | Document management |
| `useNotifications.ts` | Notification handling |
| `useAppNotifications.ts` | App notification system |
| `useAnalytics.tsx` | Analytics tracking |
| `useRealTimeMessages.ts` | Real-time messaging |
| `useRealTimeNotifications.ts` | Real-time notifications |
| `useWebhooks.ts` | Webhook management |
| `useDebounce.ts` | Debounce utility |
| `useLocalStorage.ts` | localStorage hook |
| `useMediaQuery.ts` | Responsive queries |
| `useKeyboardShortcuts.ts` | Keyboard shortcuts |
| `useToast.ts` | Toast notifications |

---

## TYPES

### Type Definition Map

| File | Contents |
|------|----------|
| `index.ts` | Core shared types |
| `auth.ts` | Authentication types |
| `crm.ts` | CRM types (Contact, Deal, etc.) |
| `email.ts` | Email marketing types |
| `campaigns.ts` | Campaign types |
| `analytics.ts` | Analytics types |
| `financial.ts` | Financial types |
| `client.ts` | Client types |
| `notifications.ts` | Notification types |
| `knowledgeBase.ts` | Knowledge base types |
| `landingPage.ts` | Landing page types |
| `storage.ts` | Storage key enums |

---

## PAGES

### Route Pages

| Page | Route | Purpose |
|------|-------|---------|
| `AddClientPage.tsx` | `/add-client` | Add new client |
| `ResetPasswordPage.tsx` | `/reset-password` | Password reset |
| `AcceptInvitationPage.tsx` | `/accept-invitation` | Accept team invite |
| `LandingPageBuilderPage.tsx` | `/landing/*` | Landing page builder |
| `TermsConditions.tsx` | `/terms` | Terms & conditions |
| `PrivacyPolicy.tsx` | `/privacy` | Privacy policy |
| `CCPANotice.tsx` | `/ccpa` | CCPA notice |
| `TeamManagementPage.tsx` | (internal) | Team management |

---

## CONTEXTS

### React Context Providers

| Context | Purpose |
|---------|---------|
| `SecurityContext.tsx` | CSRF tokens, security headers, session |
| `ToastContext.tsx` | Toast notification provider |

---

## CONFIG

### Configuration Files

| File | Purpose |
|------|---------|
| `api.ts` | API endpoints (150+ endpoints) |
| `integrations.ts` | Third-party integration config |

---

## UTILS

### Utility Functions

| File | Purpose |
|------|---------|
| `validation.ts` | Form validation |
| `constants.ts` | App constants |
| `dateHelpers.ts` | Date utilities |
| `formatters.ts` | Data formatters |
| `csvExport.ts` | CSV export utility |
| `historyTracking.ts` | History utilities |

---

## DATA FLOW DIAGRAM

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Components (Dashboard, CRMManager, etc.)               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                  │
│                              ▼                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Custom Hooks (useApiData, useNotifications, etc.)      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                  │
│              ┌───────────────┼───────────────┐                  │
│              ▼               ▼               ▼                  │
│  ┌─────────────────┐ ┌─────────────┐ ┌─────────────────────┐   │
│  │  Zustand Stores │ │  Services   │ │  Context Providers  │   │
│  │  (State Mgmt)   │ │  (API)      │ │  (Security, Toast)  │   │
│  └─────────────────┘ └─────────────┘ └─────────────────────┘   │
│              │               │                                  │
│              │               ▼                                  │
│              │   ┌─────────────────────────────────────────┐   │
│              │   │  Axios Client (api.ts)                  │   │
│              │   │  - Request interceptors                 │   │
│              │   │  - Response interceptors                │   │
│              │   │  - Error handling                       │   │
│              │   └─────────────────────────────────────────┘   │
│              │               │                                  │
│              ▼               ▼                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  localStorage (Persistence)  │  Backend API             │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## FILE NAMING CONVENTIONS

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `Dashboard.tsx` |
| Hooks | camelCase with `use` | `useApiData.ts` |
| Services | camelCase with `Service` | `crmService.ts` |
| Stores | camelCase with `Store` | `crmStore.ts` |
| Types | camelCase | `crm.ts` |
| Utils | camelCase | `validation.ts` |
| Contexts | PascalCase with `Context` | `SecurityContext.tsx` |
| Pages | PascalCase with `Page` | `AddClientPage.tsx` |

---

## COMMON PATTERNS

### Component with Data Fetching
```typescript
const MyComponent = () => {
  const { data, loading, error } = useApiData(() => myService.getData());
  const { someState, setSomeState } = useMyStore();

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorDisplay error={error} />;

  return <div>{/* UI */}</div>;
};
```

### Store with Persistence
```typescript
export const useMyStore = create<MyStoreType>()(
  subscribeWithSelector((set, get) => ({
    data: [],
    setData: (data) => {
      set({ data });
      storage.set(StorageKeys.MY_DATA, data);
    },
    loadFromStorage: () => {
      const data = storage.get(StorageKeys.MY_DATA);
      if (data) set({ data });
    }
  }))
);
```

### Service Pattern
```typescript
export const myService = {
  getData: async (): Promise<MyType[]> => {
    const response = await apiClient.get(ENDPOINTS.MY_DATA);
    return response.data;
  },
  createItem: async (data: CreateMyType): Promise<MyType> => {
    const response = await apiClient.post(ENDPOINTS.MY_DATA, data);
    return response.data;
  }
};
```

---

## QUICK NAVIGATION

### By Feature
- **Ad Campaigns**: `/components/ad-campaign/`, `/stores/adCampaignStore.ts`, `/services/adPlatformService.ts`
- **CRM**: `/components/crm/`, `/stores/crmStore.ts`, `/services/crmService.ts`
- **Email Marketing**: `/components/email-marketing/`, `/stores/emailMarketingStore.ts`, `/services/emailMarketingService.ts`
- **Analytics**: `/components/analytics/`, `/services/analyticsService.ts`
- **Content**: `/components/content-generation/`, `/components/content-approval/`
- **Clients**: `/components/client/`, `/stores/comprehensiveClientStore.ts`
- **Financial**: `/components/financial/`, `/stores/financialStore.ts`, `/services/financialService.ts`

### By Functionality
- **Authentication**: `/stores/customAuthStore.ts`, `/services/customAuth.ts`, `/components/auth/`
- **State Management**: `/stores/` (all files)
- **API Calls**: `/services/` (all files)
- **UI Components**: `/components/common/`, `/components/ui/`
- **Configuration**: `/config/api.ts`, `/config/integrations.ts`

---

*Last Updated: January 2025*
*Auto-generated architecture documentation*
