# CRM Module

> Customer relationship management with contacts, deals, and pipeline management

## Overview

This module provides comprehensive CRM capabilities:
- Contact management
- Deal tracking and pipeline
- Activity logging
- Lead scoring
- Task management
- Email integration

## Components

| Component | Purpose |
|-----------|---------|
| `EnhancedContactsTable.tsx` | Advanced contacts table with filtering |
| `ContactForm.tsx` | Contact add/edit form |
| `DealForm.tsx` | Deal add/edit form |
| `DealsKanban.tsx` | Kanban board for deals |
| `PipelineManager.tsx` | Pipeline configuration |
| `ActivityTimeline.tsx` | Activity history |
| `TaskManager.tsx` | Task management |
| `EmailHistory.tsx` | Email thread history |
| `ImportContacts.tsx` | Contact import wizard |
| `LeadScoringConfig.tsx` | Lead scoring rules |
| `CustomFields.tsx` | Custom field configuration |

## Entry Points

```tsx
// Full CRM Manager
import { CRMManager } from '@/components/CRMManager';
// or
import { EnhancedCRMManager } from '@/components/EnhancedCRMManager';

// In Dashboard
<CRMManager />
```

## Related Files

| Type | File | Purpose |
|------|------|---------|
| Store | `/stores/crmStore.ts` | CRM state management |
| Service | `/services/crmService.ts` | CRM API operations |
| Service | `/services/crmEmailIntegrationService.ts` | Email integration |
| Types | `/types/crm.ts` | CRM type definitions |

## Data Flow

```
CRMManager / EnhancedCRMManager
    │
    ├── useCrmStore() ──► Contacts, deals, activities
    │
    ├── crmService ──► Backend API
    │
    └── Components
        ├── EnhancedContactsTable ──► View/filter contacts
        ├── DealsKanban ──► Pipeline view
        ├── ActivityTimeline ──► Activity log
        ├── TaskManager ──► Tasks
        └── PipelineManager ──► Configure pipelines
```

## Key Features

### Contact Management
- Contact profiles with custom fields
- Company associations
- Contact timeline
- Communication history
- Tags and segments
- Bulk operations

### Deal Pipeline
- Multiple pipelines
- Kanban drag-and-drop
- Deal stages
- Win/loss tracking
- Revenue forecasting
- Probability scoring

### Activity Tracking
- Calls, emails, meetings
- Notes and tasks
- Activity reminders
- Team collaboration
- Automatic logging

### Lead Scoring
- Rule-based scoring
- Behavioral triggers
- Score thresholds
- Automatic qualification
- Score decay

### Integration
- Email sync
- Calendar sync
- Phone integration
- Form submissions
- Website tracking
