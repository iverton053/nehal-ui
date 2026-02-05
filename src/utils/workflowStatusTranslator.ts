// ============================================
// WORKFLOW STATUS TRANSLATOR
// Translates n8n workflow statuses to user-friendly messages
// ============================================

export interface WorkflowStatus {
  code: string;
  status: 'success' | 'running' | 'error' | 'warning' | 'pending' | 'stopped';
  userMessage: string;
  actionable?: string;
  icon: 'check' | 'spinner' | 'error' | 'warning' | 'clock' | 'stop';
  color: string;
}

// Map of n8n status codes to user-friendly translations
const statusTranslations: Record<string, WorkflowStatus> = {
  // Success states
  'success': {
    code: 'success',
    status: 'success',
    userMessage: 'Completed successfully',
    icon: 'check',
    color: 'green'
  },
  'executed': {
    code: 'executed',
    status: 'success',
    userMessage: 'Task completed',
    icon: 'check',
    color: 'green'
  },
  'completed': {
    code: 'completed',
    status: 'success',
    userMessage: 'All steps finished',
    icon: 'check',
    color: 'green'
  },

  // Running states
  'running': {
    code: 'running',
    status: 'running',
    userMessage: 'Processing in progress...',
    icon: 'spinner',
    color: 'blue'
  },
  'active': {
    code: 'active',
    status: 'running',
    userMessage: 'Workflow is active',
    icon: 'spinner',
    color: 'blue'
  },
  'executing': {
    code: 'executing',
    status: 'running',
    userMessage: 'Running automation...',
    icon: 'spinner',
    color: 'blue'
  },
  'waiting': {
    code: 'waiting',
    status: 'running',
    userMessage: 'Waiting for external response',
    actionable: 'Check connected service',
    icon: 'clock',
    color: 'blue'
  },

  // Pending states
  'pending': {
    code: 'pending',
    status: 'pending',
    userMessage: 'Scheduled to run',
    icon: 'clock',
    color: 'yellow'
  },
  'queued': {
    code: 'queued',
    status: 'pending',
    userMessage: 'In queue - will start soon',
    icon: 'clock',
    color: 'yellow'
  },
  'scheduled': {
    code: 'scheduled',
    status: 'pending',
    userMessage: 'Scheduled for later',
    icon: 'clock',
    color: 'yellow'
  },

  // Warning states
  'partial': {
    code: 'partial',
    status: 'warning',
    userMessage: 'Completed with some issues',
    actionable: 'Review workflow results',
    icon: 'warning',
    color: 'yellow'
  },
  'timeout': {
    code: 'timeout',
    status: 'warning',
    userMessage: 'Operation timed out',
    actionable: 'Try running again',
    icon: 'warning',
    color: 'yellow'
  },
  'rate_limited': {
    code: 'rate_limited',
    status: 'warning',
    userMessage: 'Rate limit reached - waiting',
    actionable: 'Will retry automatically',
    icon: 'warning',
    color: 'yellow'
  },

  // Error states
  'error': {
    code: 'error',
    status: 'error',
    userMessage: 'Something went wrong',
    actionable: 'Check workflow configuration',
    icon: 'error',
    color: 'red'
  },
  'failed': {
    code: 'failed',
    status: 'error',
    userMessage: 'Workflow failed',
    actionable: 'Review error details',
    icon: 'error',
    color: 'red'
  },
  'crashed': {
    code: 'crashed',
    status: 'error',
    userMessage: 'Unexpected failure occurred',
    actionable: 'Contact support if persists',
    icon: 'error',
    color: 'red'
  },
  'auth_error': {
    code: 'auth_error',
    status: 'error',
    userMessage: 'Authentication failed',
    actionable: 'Reconnect your account',
    icon: 'error',
    color: 'red'
  },
  'invalid_data': {
    code: 'invalid_data',
    status: 'error',
    userMessage: 'Invalid data received',
    actionable: 'Check input format',
    icon: 'error',
    color: 'red'
  },

  // Stopped states
  'stopped': {
    code: 'stopped',
    status: 'stopped',
    userMessage: 'Workflow stopped',
    icon: 'stop',
    color: 'gray'
  },
  'cancelled': {
    code: 'cancelled',
    status: 'stopped',
    userMessage: 'Cancelled by user',
    icon: 'stop',
    color: 'gray'
  },
  'disabled': {
    code: 'disabled',
    status: 'stopped',
    userMessage: 'Workflow is disabled',
    actionable: 'Enable to run',
    icon: 'stop',
    color: 'gray'
  },
  'paused': {
    code: 'paused',
    status: 'stopped',
    userMessage: 'Temporarily paused',
    actionable: 'Resume when ready',
    icon: 'stop',
    color: 'gray'
  }
};

// Workflow-specific translations
const workflowTranslations: Record<string, Record<string, string>> = {
  'email-campaign': {
    'running': 'Sending emails...',
    'success': 'All emails sent successfully',
    'partial': 'Some emails failed to send',
    'error': 'Email delivery failed'
  },
  'social-post': {
    'running': 'Publishing to social media...',
    'success': 'Posted to all platforms',
    'partial': 'Posted to some platforms',
    'error': 'Unable to publish'
  },
  'lead-enrichment': {
    'running': 'Enriching lead data...',
    'success': 'Lead data enriched',
    'error': 'Could not enrich lead'
  },
  'client-onboarding': {
    'running': 'Setting up new client...',
    'success': 'Client onboarded successfully',
    'error': 'Onboarding incomplete'
  },
  'invoice-generation': {
    'running': 'Generating invoice...',
    'success': 'Invoice created and sent',
    'error': 'Invoice generation failed'
  },
  'report-generation': {
    'running': 'Generating report...',
    'success': 'Report ready to view',
    'error': 'Report generation failed'
  },
  'data-sync': {
    'running': 'Syncing data...',
    'success': 'All data synced',
    'partial': 'Partial sync completed',
    'error': 'Sync failed'
  }
};

/**
 * Translate a workflow status code to user-friendly message
 */
export function translateWorkflowStatus(
  statusCode: string,
  workflowType?: string
): WorkflowStatus {
  const normalizedCode = statusCode.toLowerCase().trim();

  // Check for workflow-specific translation first
  if (workflowType && workflowTranslations[workflowType]) {
    const customMessage = workflowTranslations[workflowType][normalizedCode];
    if (customMessage) {
      const baseStatus = statusTranslations[normalizedCode] || statusTranslations['pending'];
      return {
        ...baseStatus,
        userMessage: customMessage
      };
    }
  }

  // Return matched status or default
  return statusTranslations[normalizedCode] || {
    code: normalizedCode,
    status: 'pending',
    userMessage: `Status: ${statusCode}`,
    icon: 'clock',
    color: 'gray'
  };
}

/**
 * Get color class for status
 */
export function getStatusColorClass(status: WorkflowStatus['status']): string {
  switch (status) {
    case 'success': return 'text-green-500 bg-green-500/10';
    case 'running': return 'text-blue-500 bg-blue-500/10';
    case 'error': return 'text-red-500 bg-red-500/10';
    case 'warning': return 'text-yellow-500 bg-yellow-500/10';
    case 'pending': return 'text-yellow-500 bg-yellow-500/10';
    case 'stopped': return 'text-gray-500 bg-gray-500/10';
    default: return 'text-gray-500 bg-gray-500/10';
  }
}

/**
 * Format workflow execution time
 */
export function formatExecutionTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  if (ms < 3600000) return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
  return `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
}

/**
 * Get progress percentage from status
 */
export function getProgressFromStatus(status: WorkflowStatus['status']): number {
  switch (status) {
    case 'success': return 100;
    case 'running': return 50;
    case 'pending': return 0;
    case 'error': return 100;
    case 'warning': return 100;
    case 'stopped': return 0;
    default: return 0;
  }
}

export default translateWorkflowStatus;
