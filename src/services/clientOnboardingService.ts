/**
 * Client Onboarding Service
 * Frontend service for interacting with the client onboarding API
 * Replaces n8n workflow automation with code-based solution
 */

const API_BASE = '/api/crm';

export interface OnboardingClientData {
  name: string;
  email: string;
  company: string;
  phone?: string;
  website?: string;
  serviceType: 'ppc' | 'seo' | 'social' | 'email' | 'full_service' | 'custom';
  monthlyRetainer: number;
  billingCycle: 'monthly' | 'annual';
  timezone?: string;
  industry?: string;
  companySize?: string;
  goals?: string[];
  referralSource?: string;
  notes?: string;
}

export interface OnboardingTask {
  id: string;
  name: string;
  description: string;
  category: 'setup' | 'communication' | 'integration' | 'training' | 'delivery';
  order: number;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  dueDate?: string;
  completedAt?: string;
  completedBy?: string;
  autoExecutable: boolean;
  dependencies?: string[];
}

export interface OnboardingMilestone {
  id: string;
  name: string;
  description: string;
  phase: number;
  isCompleted: boolean;
  completedAt?: string;
  requiredTasks: string[];
}

export interface OnboardingRecord {
  id: string;
  contactId: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'stalled';
  startedAt: string;
  completedAt?: string;
  currentPhase: number;
  totalPhases: number;
  tasks: OnboardingTask[];
  milestones: OnboardingMilestone[];
  healthScore: number;
  lastActivityAt: string;
  clientData: OnboardingClientData;
  notes: string[];
  emailsSent: Array<{
    type: string;
    sentAt: string;
    status: string;
  }>;
}

export interface OnboardingStats {
  total: number;
  inProgress: number;
  completed: number;
  stalled: number;
  avgCompletionTime: number;
  avgHealthScore: number;
}

export interface OnboardingResult {
  success: boolean;
  onboardingId?: string;
  contactId?: string;
  welcomeEmailSent: boolean;
  tasksCreated: number;
  message: string;
  error?: string;
}

class ClientOnboardingService {
  private static instance: ClientOnboardingService;

  private constructor() {}

  public static getInstance(): ClientOnboardingService {
    if (!ClientOnboardingService.instance) {
      ClientOnboardingService.instance = new ClientOnboardingService();
    }
    return ClientOnboardingService.instance;
  }

  /**
   * Initiate client onboarding
   */
  async initiateOnboarding(clientData: OnboardingClientData): Promise<OnboardingResult> {
    try {
      const response = await fetch(`${API_BASE}/onboarding`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(clientData)
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          welcomeEmailSent: false,
          tasksCreated: 0,
          message: data.message || 'Failed to initiate onboarding',
          error: data.error
        };
      }

      return {
        success: true,
        onboardingId: data.data.onboardingId,
        contactId: data.data.contactId,
        welcomeEmailSent: data.data.welcomeEmailSent,
        tasksCreated: data.data.tasksCreated,
        message: data.message
      };
    } catch (error) {
      console.error('Onboarding initiation failed:', error);
      return {
        success: false,
        welcomeEmailSent: false,
        tasksCreated: 0,
        message: 'Network error',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get all onboarding records
   */
  async getOnboardings(options: {
    status?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ onboardings: OnboardingRecord[]; total: number }> {
    try {
      const params = new URLSearchParams();
      if (options.status) params.append('status', options.status);
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.offset) params.append('offset', options.offset.toString());

      const response = await fetch(`${API_BASE}/onboarding?${params.toString()}`, {
        credentials: 'include'
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return { onboardings: [], total: 0 };
      }

      return {
        onboardings: data.data,
        total: data.pagination?.total || data.data.length
      };
    } catch (error) {
      console.error('Failed to fetch onboardings:', error);
      return { onboardings: [], total: 0 };
    }
  }

  /**
   * Get onboarding statistics
   */
  async getStats(): Promise<OnboardingStats | null> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/stats`, {
        credentials: 'include'
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return null;
      }

      return data.data;
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      return null;
    }
  }

  /**
   * Get single onboarding record
   */
  async getOnboarding(id: string): Promise<OnboardingRecord | null> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/${id}`, {
        credentials: 'include'
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return null;
      }

      return data.data;
    } catch (error) {
      console.error('Failed to fetch onboarding:', error);
      return null;
    }
  }

  /**
   * Get onboarding by contact ID
   */
  async getOnboardingByContact(contactId: string): Promise<OnboardingRecord | null> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/contact/${contactId}`, {
        credentials: 'include'
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return null;
      }

      return data.data;
    } catch (error) {
      console.error('Failed to fetch onboarding by contact:', error);
      return null;
    }
  }

  /**
   * Complete a task
   */
  async completeTask(
    onboardingId: string,
    taskId: string,
    notes?: string
  ): Promise<{ success: boolean; message: string; milestoneCompleted?: string }> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/${onboardingId}/tasks/${taskId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ notes })
      });

      const data = await response.json();

      return {
        success: data.success,
        message: data.message || (data.success ? 'Task completed' : 'Failed to complete task'),
        milestoneCompleted: data.milestoneCompleted
      };
    } catch (error) {
      console.error('Failed to complete task:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Skip a task
   */
  async skipTask(
    onboardingId: string,
    taskId: string,
    reason: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/${onboardingId}/tasks/${taskId}/skip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ reason })
      });

      const data = await response.json();

      return {
        success: data.success,
        message: data.message || (data.success ? 'Task skipped' : 'Failed to skip task')
      };
    } catch (error) {
      console.error('Failed to skip task:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Add note to onboarding
   */
  async addNote(onboardingId: string, note: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/${onboardingId}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ note })
      });

      const data = await response.json();

      return {
        success: data.success,
        message: data.message || (data.success ? 'Note added' : 'Failed to add note')
      };
    } catch (error) {
      console.error('Failed to add note:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Send follow-up email
   */
  async sendFollowUp(
    onboardingId: string,
    type: 'reminder' | 'milestone' | 'stalled' = 'reminder'
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/${onboardingId}/send-follow-up`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ type })
      });

      const data = await response.json();

      return {
        success: data.success,
        message: data.message || (data.success ? 'Follow-up sent' : 'Failed to send follow-up')
      };
    } catch (error) {
      console.error('Failed to send follow-up:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Check for stalled onboardings
   */
  async checkStalledOnboardings(stalledDays: number = 3): Promise<{
    success: boolean;
    stalledCount: number;
    stalledIds: string[];
  }> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/check-stalled`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ stalledDays })
      });

      const data = await response.json();

      return {
        success: data.success,
        stalledCount: data.data?.stalledCount || 0,
        stalledIds: data.data?.stalledIds || []
      };
    } catch (error) {
      console.error('Failed to check stalled onboardings:', error);
      return {
        success: false,
        stalledCount: 0,
        stalledIds: []
      };
    }
  }
}

export const clientOnboardingService = ClientOnboardingService.getInstance();
export default clientOnboardingService;
