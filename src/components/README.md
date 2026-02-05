# Components Directory

> All UI components for the Iverton AI Dashboard

## Structure

```
components/
├── README.md                    # This file
│
├── Dashboard.tsx                # Main dashboard container
├── AdCampaignManager.tsx        # Ad campaign management
├── CRMManager.tsx               # CRM management
├── EnhancedCRMManager.tsx       # Enhanced CRM features
│
├── common/                      # Shared utility components
├── ui/                          # Shared UI primitives
│
└── [feature-folders]/           # Feature-specific components
```

## Feature Folders

| Folder | Purpose | Key Components |
|--------|---------|----------------|
| `ad-campaign/` | Ad platform management | ABTestingManager, AudienceTargeting, CostTracking |
| `email-marketing/` | Email campaigns | EmailMarketingDashboard, TemplateEditor, Subscribers |
| `crm/` | Customer relationship | ContactsTable, DealsKanban, PipelineManager |
| `analytics/` | Analytics & reporting | AnalyticsDashboard, ReportBuilder, ROICalculator |
| `social-media/` | Social management | SocialMediaDashboard, PostScheduler, ContentCalendar |
| `content-generation/` | AI content creation | BlogPostGenerator, AdCopyGenerator, ScriptGenerator |
| `content-approval/` | Approval workflows | ContentApprovalApp, ApprovalQueue |
| `automation/` | Workflow automation | AutomationHub, WorkflowBuilder |
| `seo/` | SEO tools | SEODashboard, KeywordResearch, SEOAudit |
| `financial/` | Financial tracking | FinancialDashboard, InvoiceManager, ExpenseTracker |
| `client/` | Client management | ClientsList, AddClientForm, ClientDetails |
| `client-portal/` | White-label portals | ClientPortalApp, ClientPortalEditor |
| `client-onboarding/` | Onboarding flows | OnboardingWizard, OnboardingTasks |
| `landing-page-builder/` | Landing page creation | LandingPageBuilder, blocks/, editors/ |
| `brand-assets/` | Brand asset library | BrandAssetsLibrary, AssetUploader |
| `knowledge-base/` | Knowledge management | KnowledgeBasePage, ArticleEditor |
| `team/` | Team collaboration | TeamDashboard, TeamPermissions |
| `agency/` | Agency features | AgencyDashboard, ClientAssignment |
| `settings/` | User settings | SettingsPage, ProfileSettings |
| `permissions/` | Access control | RoleManager, PermissionMatrix |
| `integrations/` | Third-party integrations | IntegrationsMarketplace |
| `notifications/` | Notification system | NotificationPanel, ToastNotifications |
| `communication/` | Communication tools | MessageCenter, InternalChat |
| `file-manager/` | File management | FileManager, FileUploader |
| `notes/` | Note-taking | NotesManager |
| `tasks/` | Task management | TaskManager, TaskBoard |
| `time-tracking/` | Time tracking | TimeTracker |
| `platform-health/` | System monitoring | HealthDashboard |
| `security/` | Security features | SecurityMonitor |
| `compliance/` | GDPR/CCPA compliance | ComplianceManager |
| `enterprise/` | Enterprise features | EnterpriseDashboard |
| `theme/` | Theme management | ThemeSelector |
| `widgets/` | Dashboard widgets | Various widgets |
| `modals/` | Modal dialogs | Various modals |
| `forms/` | Form components | Various forms |
| `navigation/` | Navigation components | Sidebar, Header |
| `onboarding/` | Setup wizards | SetupWizard |
| `overview/` | Dashboard overview | OverviewWidgets |
| `auth/` | Authentication UI | LoginForm, RegisterForm |
| `dashboard/` | Dashboard layout | DashboardLayout |
| `demos/` | Demo components | Feature demos |

## Shared Components

### `/common/` - Utility Components
- `LoadingSpinner` - Loading indicators
- `ErrorDisplay` - Error messages
- `ErrorBoundary` - Error boundaries (global, section, widget)
- `Toast` - Toast notifications
- `Breadcrumbs` - Breadcrumb navigation
- `EmptyState` - Empty state displays
- `SkeletonLoader` - Skeleton loading (card, table, stats, chart)
- `UniversalSearch` - Global search
- `SortableTable` - Sortable data tables
- `Tooltip` - Tooltips
- `AccessibleModal` - Accessible modals

### `/ui/` - UI Primitives
- `Tabs` - Tab component
- `KeyboardShortcutsHelp` - Keyboard shortcuts modal
- `CustomViewsSelector` - View selector
- `ThemeCustomizer` - Theme customization
- `SmartLoadingStates` - Smart loading indicators

## Component Patterns

### Standard Component
```tsx
import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { myService } from '@/services/myService';
import { LoadingSpinner, ErrorDisplay } from '@/components/common';

export const MyComponent = () => {
  const { data, loading, error } = useApiData(() => myService.getData());

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorDisplay error={error} />;

  return (
    <div className="glass-effect p-6 rounded-xl">
      {/* Component content */}
    </div>
  );
};
```

### Feature Entry Point
Each feature folder should have a main component that serves as the entry point:
- `ad-campaign/` → `EnhancedAdCampaignManager.tsx`
- `email-marketing/` → `EmailMarketingDashboard.tsx`
- `crm/` → `EnhancedCRMManager.tsx` or `CRMManager.tsx`

## Naming Conventions

| Pattern | Usage | Example |
|---------|-------|---------|
| `*Manager.tsx` | Container/control components | `CRMManager.tsx` |
| `*Dashboard.tsx` | Feature dashboards | `AnalyticsDashboard.tsx` |
| `*Modal.tsx` | Modal dialogs | `EditClientModal.tsx` |
| `*Wizard.tsx` | Multi-step flows | `OnboardingWizard.tsx` |
| `*Card.tsx` | Card components | `ClientCard.tsx` |
| `*Form.tsx` | Form components | `ContactForm.tsx` |
| `*Table.tsx` | Table components | `ContactsTable.tsx` |
| `*List.tsx` | List components | `ArticleList.tsx` |
| `Enhanced*.tsx` | Advanced versions | `EnhancedCRMManager.tsx` |

## Styling

All components use **Tailwind CSS** with custom glass-effect classes:
- `glass-effect` - Standard glass morphism
- `glass-premium` - Enhanced glass effect
- `bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900` - Common gradient

## Related Files

- **Stores**: `/stores/*.ts` - State management
- **Services**: `/services/*.ts` - API calls
- **Hooks**: `/hooks/*.ts` - Custom hooks
- **Types**: `/types/*.ts` - TypeScript definitions
