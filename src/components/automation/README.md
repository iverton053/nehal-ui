# Automation Module

> Workflow automation and trigger-based actions

## Overview

This module provides marketing automation capabilities:
- Visual workflow builder
- Trigger-based automations
- Pre-built templates
- Multi-step sequences
- Conditional logic

## Components

| Component | Purpose |
|-----------|---------|
| `AutomationHub.tsx` | Main automation dashboard |
| `AutomationWorkflowBuilder.tsx` | Visual workflow editor |
| `WorkflowTemplates.tsx` | Pre-built templates |
| `TriggerManager.tsx` | Trigger configuration |
| `AutomationHistory.tsx` | Execution history |

## Entry Point

```tsx
import { AutomationHub } from '@/components/automation/AutomationHub';

// In Dashboard
<AutomationHub />
```

## Related Files

| Type | File | Purpose |
|------|------|---------|
| Store | `/stores/automationHubStore.ts` | Automation state |
| Store | `/stores/automationStore.ts` | Automation rules |
| Service | `/services/n8nService.ts` | N8N integration |
| Service | `/services/projectAutomationService.ts` | Project automation |

## Key Features

### Workflow Builder
- Visual drag-and-drop editor
- Node-based design
- Conditional branching
- Delay/wait steps
- Action blocks

### Triggers
- Form submissions
- Email opens/clicks
- Website visits
- Tag additions
- Date-based
- API webhooks

### Actions
- Send email
- Add tag
- Update contact
- Create task
- Notify team
- API calls

### Templates
- Welcome series
- Lead nurturing
- Re-engagement
- Post-purchase
- Event reminders

### Analytics
- Workflow performance
- Conversion tracking
- Step-by-step metrics
- A/B testing
