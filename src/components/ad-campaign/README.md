# Ad Campaign Module

> Ad platform management and campaign creation for Google, Meta, LinkedIn, and more

## Overview

This module provides comprehensive ad campaign management including:
- Multi-platform campaign creation and management
- A/B testing and optimization
- Audience targeting and segmentation
- Budget and cost tracking
- Performance analytics
- Automated optimization rules

## Components

| Component | Purpose |
|-----------|---------|
| `EnhancedAdCampaignManager.tsx` | Main entry point - full campaign management |
| `ABTestingManager.tsx` | A/B test creation and analysis |
| `AdCredentialsManager.tsx` | Platform credentials management |
| `AudienceSegmentBuilder.tsx` | Custom audience creation |
| `AudienceTargeting.tsx` | Targeting options configuration |
| `AutomatedOptimization.tsx` | Auto-optimization rules |
| `CampaignAnalytics.tsx` | Campaign performance metrics |
| `CampaignAutomationPanel.tsx` | Automation controls |
| `CampaignCreationWizard.tsx` | Step-by-step campaign creation |
| `ConnectedAdAccounts.tsx` | Connected platform accounts |
| `CostTrackingDashboard.tsx` | Budget and spend tracking |
| `DaypartingCalendar.tsx` | Time-based ad scheduling |
| `RealVsPlannedMetrics.tsx` | Performance vs plan comparison |
| `ScheduledReports.tsx` | Automated report scheduling |

## Entry Point

```tsx
import { EnhancedAdCampaignManager } from '@/components/ad-campaign/EnhancedAdCampaignManager';

// In Dashboard
<EnhancedAdCampaignManager />
```

## Related Files

| Type | File | Purpose |
|------|------|---------|
| Store | `/stores/adCampaignStore.ts` | Campaign state management |
| Service | `/services/adPlatformService.ts` | Platform API integration |
| Service | `/services/adCreationService.ts` | Ad creative generation |
| Types | `/types/campaigns.ts` | Campaign type definitions |

## Data Flow

```
EnhancedAdCampaignManager
    │
    ├── useAdCampaignStore() ──► Campaign state
    │
    ├── adPlatformService ──► Platform APIs (Google, Meta, etc.)
    │
    └── Components
        ├── CampaignCreationWizard ──► Create campaigns
        ├── CampaignAnalytics ──► View metrics
        ├── ABTestingManager ──► Manage tests
        ├── CostTrackingDashboard ──► Track spend
        └── AutomatedOptimization ──► Set rules
```

## Supported Platforms

- Google Ads
- Meta Ads (Facebook/Instagram)
- LinkedIn Ads
- TikTok Ads
- Twitter/X Ads
- Pinterest Ads

## Key Features

### Campaign Creation
- Multi-step wizard with validation
- Platform-specific settings
- Ad creative builder
- Budget allocation

### A/B Testing
- Split testing across platforms
- Statistical significance calculation
- Automated winner selection
- Multi-variant support

### Audience Targeting
- Demographics
- Interests
- Behaviors
- Custom audiences
- Lookalike audiences
- Retargeting

### Cost Tracking
- Real-time spend monitoring
- Budget alerts
- Cost per acquisition (CPA)
- Return on ad spend (ROAS)

### Automation
- Bid optimization
- Budget pacing
- Performance-based rules
- Scheduled actions
