# Email Marketing Module

> Complete email marketing suite with campaign management, automation, and analytics

## Overview

This module provides end-to-end email marketing capabilities:
- Campaign creation and scheduling
- Template design and library
- Subscriber management and segmentation
- Automation workflows
- A/B testing
- Deliverability monitoring
- Performance analytics

## Components

| Component | Purpose |
|-----------|---------|
| `EmailMarketingDashboard.tsx` | Main entry point - overview and navigation |
| `EmailCampaignManager.tsx` | Campaign list and management |
| `EmailCampaignBuilder.tsx` | Visual campaign builder |
| `EmailCampaignStats.tsx` | Campaign performance stats |
| `EmailTemplateEditor.tsx` | Template editing interface |
| `EmailTemplateLibrary.tsx` | Template library and management |
| `EmailAnalyticsDashboard.tsx` | Comprehensive analytics |
| `SubscriberManager.tsx` | Subscriber list management |
| `SubscriberImportWizard.tsx` | Bulk subscriber import |
| `SubscriberSegments.tsx` | Segmentation tools |
| `EmailAutomationBuilder.tsx` | Automation workflow builder |
| `EmailAutomationTemplates.tsx` | Pre-built automation templates |
| `ABTestingPanel.tsx` | A/B testing interface |
| `AIABTestingCampaign.tsx` | AI-powered A/B testing |
| `AIEmailGenerator.tsx` | AI content generation |
| `DeliverabilityMonitor.tsx` | Deliverability tracking |
| `UnsubscribeManager.tsx` | Unsubscribe handling |
| `SendingProfileManager.tsx` | Sending domain profiles |
| `DomainVerification.tsx` | Domain DNS setup |
| `EmailScheduler.tsx` | Campaign scheduling |
| `EmailPerformanceOptimizer.tsx` | Performance optimization |

## Entry Point

```tsx
import { EmailMarketingDashboard } from '@/components/email-marketing/EmailMarketingDashboard';

// In Dashboard
<EmailMarketingDashboard />
```

## Related Files

| Type | File | Purpose |
|------|------|---------|
| Store | `/stores/emailMarketingStore.ts` | Email marketing state |
| Service | `/services/emailMarketingService.ts` | Email API operations |
| Service | `/services/emailDeliveryService.ts` | Delivery handling |
| Types | `/types/email.ts` | Email type definitions |

## Data Flow

```
EmailMarketingDashboard
    │
    ├── useEmailMarketingStore() ──► Campaign/subscriber state
    │
    ├── emailMarketingService ──► Backend API
    │
    └── Components
        ├── EmailCampaignBuilder ──► Create campaigns
        ├── SubscriberManager ──► Manage subscribers
        ├── EmailAutomationBuilder ──► Build automations
        ├── EmailAnalyticsDashboard ──► View analytics
        └── DeliverabilityMonitor ──► Track delivery
```

## Key Features

### Campaign Management
- Drag-and-drop email builder
- Rich text editor
- Template library
- Scheduling and timezone handling
- Send time optimization

### Subscriber Management
- List management
- CSV/Excel import
- Segmentation rules
- Custom fields
- Tagging system
- Subscription preferences

### Automation
- Trigger-based workflows
- Welcome sequences
- Abandoned cart flows
- Re-engagement campaigns
- Birthday/anniversary emails
- Lead nurturing

### A/B Testing
- Subject line testing
- Content testing
- Send time testing
- AI-powered recommendations
- Statistical significance

### Analytics
- Open rates
- Click rates
- Conversion tracking
- Revenue attribution
- Engagement scoring
- Heatmaps

### Deliverability
- Domain authentication (SPF, DKIM, DMARC)
- Bounce handling
- Complaint management
- IP warming
- Blacklist monitoring
