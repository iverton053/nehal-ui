/**
 * useClientOnboarding Hook
 *
 * Enables creating onboarding task lists when a CRM deal is won.
 * Generates templated tasks for new client onboarding.
 */

import { useCallback } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { Deal, Contact } from '../types/crm';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface OnboardingTask {
  id: string;
  name: string;
  description: string;
  category: 'setup' | 'communication' | 'integration' | 'training' | 'delivery';
  order: number;
  dueInDays: number;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  autoExecutable: boolean;
  dependencies?: string[];
}

export interface OnboardingTemplate {
  id: string;
  name: string;
  description: string;
  tasks: OnboardingTask[];
  estimatedDays: number;
}

export interface CreateOnboardingOptions {
  deal: Deal;
  contact?: Contact;
  templateId: string;
  customTasks?: Partial<OnboardingTask>[];
  assigneeId?: string;
  startDate?: Date;
}

export interface CreateOnboardingResult {
  success: boolean;
  taskCount?: number;
  error?: string;
}

// Default onboarding templates
const ONBOARDING_TEMPLATES: OnboardingTemplate[] = [
  {
    id: 'standard',
    name: 'Standard Client Onboarding',
    description: 'Comprehensive onboarding for new clients',
    estimatedDays: 14,
    tasks: [
      {
        id: 'welcome_call',
        name: 'Schedule Welcome Call',
        description: 'Schedule and conduct initial welcome call to introduce the team and set expectations',
        category: 'communication',
        order: 1,
        dueInDays: 1,
        priority: 'high',
        autoExecutable: false,
      },
      {
        id: 'contract_review',
        name: 'Contract & Agreement Review',
        description: 'Review signed contract and ensure all terms are understood by both parties',
        category: 'setup',
        order: 2,
        dueInDays: 2,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['welcome_call'],
      },
      {
        id: 'access_setup',
        name: 'Set Up Access & Credentials',
        description: 'Collect necessary credentials and set up access to client platforms',
        category: 'integration',
        order: 3,
        dueInDays: 3,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['contract_review'],
      },
      {
        id: 'brand_guidelines',
        name: 'Collect Brand Guidelines',
        description: 'Gather brand assets, style guides, and messaging guidelines',
        category: 'setup',
        order: 4,
        dueInDays: 4,
        priority: 'medium',
        autoExecutable: false,
      },
      {
        id: 'goals_kpis',
        name: 'Define Goals & KPIs',
        description: 'Document specific goals, KPIs, and success metrics',
        category: 'communication',
        order: 5,
        dueInDays: 5,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['welcome_call'],
      },
      {
        id: 'platform_audit',
        name: 'Platform & Analytics Audit',
        description: 'Audit existing platforms, accounts, and analytics setup',
        category: 'integration',
        order: 6,
        dueInDays: 7,
        priority: 'medium',
        autoExecutable: false,
        dependencies: ['access_setup'],
      },
      {
        id: 'strategy_document',
        name: 'Create Strategy Document',
        description: 'Develop initial strategy document based on goals and audit findings',
        category: 'delivery',
        order: 7,
        dueInDays: 10,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['goals_kpis', 'platform_audit'],
      },
      {
        id: 'kickoff_meeting',
        name: 'Project Kickoff Meeting',
        description: 'Present strategy and get client approval to begin work',
        category: 'communication',
        order: 8,
        dueInDays: 12,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['strategy_document'],
      },
      {
        id: 'onboarding_complete',
        name: 'Complete Onboarding Checklist',
        description: 'Verify all onboarding tasks are complete and client is ready for active service',
        category: 'setup',
        order: 9,
        dueInDays: 14,
        priority: 'medium',
        autoExecutable: false,
        dependencies: ['kickoff_meeting'],
      },
    ],
  },
  {
    id: 'quick',
    name: 'Quick Start Onboarding',
    description: 'Fast-track onboarding for smaller engagements',
    estimatedDays: 5,
    tasks: [
      {
        id: 'intro_call',
        name: 'Introduction Call',
        description: 'Quick introduction and scope confirmation',
        category: 'communication',
        order: 1,
        dueInDays: 1,
        priority: 'high',
        autoExecutable: false,
      },
      {
        id: 'access_collection',
        name: 'Collect Access Details',
        description: 'Gather all necessary credentials and access information',
        category: 'integration',
        order: 2,
        dueInDays: 2,
        priority: 'high',
        autoExecutable: false,
      },
      {
        id: 'quick_audit',
        name: 'Quick Platform Review',
        description: 'Brief review of existing setup and identify quick wins',
        category: 'integration',
        order: 3,
        dueInDays: 3,
        priority: 'medium',
        autoExecutable: false,
      },
      {
        id: 'start_work',
        name: 'Begin Active Work',
        description: 'Start executing on agreed deliverables',
        category: 'delivery',
        order: 4,
        dueInDays: 5,
        priority: 'high',
        autoExecutable: false,
      },
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise Onboarding',
    description: 'Comprehensive onboarding for enterprise clients',
    estimatedDays: 30,
    tasks: [
      {
        id: 'stakeholder_intro',
        name: 'Stakeholder Introduction Meeting',
        description: 'Meet all key stakeholders and decision makers',
        category: 'communication',
        order: 1,
        dueInDays: 3,
        priority: 'high',
        autoExecutable: false,
      },
      {
        id: 'legal_review',
        name: 'Legal & Compliance Review',
        description: 'Review contracts, NDAs, and compliance requirements',
        category: 'setup',
        order: 2,
        dueInDays: 5,
        priority: 'high',
        autoExecutable: false,
      },
      {
        id: 'security_audit',
        name: 'Security & Access Audit',
        description: 'Complete security questionnaire and access setup',
        category: 'integration',
        order: 3,
        dueInDays: 7,
        priority: 'high',
        autoExecutable: false,
      },
      {
        id: 'discovery_workshop',
        name: 'Discovery Workshop',
        description: 'Full-day workshop to understand business goals and challenges',
        category: 'communication',
        order: 4,
        dueInDays: 10,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['stakeholder_intro'],
      },
      {
        id: 'comprehensive_audit',
        name: 'Comprehensive Platform Audit',
        description: 'In-depth audit of all marketing platforms and data sources',
        category: 'integration',
        order: 5,
        dueInDays: 14,
        priority: 'medium',
        autoExecutable: false,
        dependencies: ['security_audit'],
      },
      {
        id: 'strategy_development',
        name: 'Strategy Development',
        description: 'Develop comprehensive marketing strategy',
        category: 'delivery',
        order: 6,
        dueInDays: 21,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['discovery_workshop', 'comprehensive_audit'],
      },
      {
        id: 'strategy_presentation',
        name: 'Strategy Presentation',
        description: 'Present strategy to stakeholders for approval',
        category: 'communication',
        order: 7,
        dueInDays: 25,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['strategy_development'],
      },
      {
        id: 'team_training',
        name: 'Team Training Session',
        description: 'Train client team on collaboration processes',
        category: 'training',
        order: 8,
        dueInDays: 28,
        priority: 'medium',
        autoExecutable: false,
      },
      {
        id: 'enterprise_kickoff',
        name: 'Official Project Kickoff',
        description: 'Formal kickoff with all stakeholders',
        category: 'communication',
        order: 9,
        dueInDays: 30,
        priority: 'high',
        autoExecutable: false,
        dependencies: ['strategy_presentation', 'team_training'],
      },
    ],
  },
];

/**
 * Generate tasks with calculated due dates
 */
function generateTasksWithDates(
  template: OnboardingTemplate,
  startDate: Date,
  dealTitle: string,
  contactName: string
): Array<OnboardingTask & { dueDate: Date; dealTitle: string; contactName: string }> {
  return template.tasks.map((task) => ({
    ...task,
    name: task.name.replace('{client}', contactName),
    description: `${task.description}\n\nDeal: ${dealTitle}`,
    dueDate: new Date(startDate.getTime() + task.dueInDays * 24 * 60 * 60 * 1000),
    dealTitle,
    contactName,
  }));
}

export const useClientOnboarding = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  /**
   * Get available onboarding templates
   */
  const getTemplates = useCallback((): OnboardingTemplate[] => {
    return ONBOARDING_TEMPLATES;
  }, []);

  /**
   * Get a specific template by ID
   */
  const getTemplate = useCallback((templateId: string): OnboardingTemplate | undefined => {
    return ONBOARDING_TEMPLATES.find((t) => t.id === templateId);
  }, []);

  /**
   * Check if a deal can have onboarding tasks created
   */
  const canCreateOnboarding = useCallback(
    (deal: Deal): { allowed: boolean; reason?: string } => {
      if (!selectedClient?.id) {
        return { allowed: false, reason: 'Please select a client first' };
      }

      // Only allow for won deals or deals in negotiation
      const allowedStages = ['negotiation', 'closed_won'];
      if (!allowedStages.includes(deal.stage)) {
        return {
          allowed: false,
          reason: `Deal must be in negotiation or closed won stage. Current stage: ${deal.stage}`,
        };
      }

      return { allowed: true };
    },
    [selectedClient]
  );

  /**
   * Get suggested template based on deal value
   */
  const getSuggestedTemplate = useCallback((deal: Deal): string => {
    if (deal.value >= 50000) return 'enterprise';
    if (deal.value >= 10000) return 'standard';
    return 'quick';
  }, []);

  /**
   * Preview tasks for a template
   */
  const previewTasks = useCallback(
    (
      deal: Deal,
      templateId: string,
      contact?: Contact,
      startDate?: Date
    ): Array<OnboardingTask & { dueDate: Date }> => {
      const template = getTemplate(templateId);
      if (!template) return [];

      const start = startDate || new Date();
      const contactName = contact?.company || contact?.name || 'Client';

      return generateTasksWithDates(template, start, deal.title, contactName);
    },
    [getTemplate]
  );

  /**
   * Create onboarding tasks for a deal
   */
  const createOnboardingTasks = useCallback(
    async (options: CreateOnboardingOptions): Promise<CreateOnboardingResult> => {
      const { deal, contact, templateId, startDate } = options;

      try {
        // Validate
        const { allowed, reason } = canCreateOnboarding(deal);
        if (!allowed) {
          return { success: false, error: reason };
        }

        const template = getTemplate(templateId);
        if (!template) {
          return { success: false, error: 'Template not found' };
        }

        const userId = authUser?.id || 'unknown-user';
        const userName =
          authUser?.full_name || authUser?.email || 'Unknown User';

        // Generate tasks
        const start = startDate || new Date();
        const contactName = contact?.company || contact?.name || 'Client';
        const tasks = generateTasksWithDates(template, start, deal.title, contactName);

        // Create tasks via API
        const token = getAuthToken();

        let createdCount = 0;
        for (const task of tasks) {
          try {
            const response = await fetch('/api/tasks', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                title: task.name,
                description: task.description,
                type: 'onboarding',
                priority: task.priority,
                status: 'todo',
                due_date: task.dueDate.toISOString(),
                client_id: selectedClient?.id,
                tags: ['onboarding', templateId, deal.id],
                related_to: {
                  entity_type: 'Deal',
                  entity_id: deal.id,
                },
                assigned_to: options.assigneeId || userId,
                automation_triggered: false,
              }),
            });

            if (response.ok) {
              createdCount++;
            }
          } catch (err) {
            console.error(`Error creating task: ${task.name}`, err);
          }
        }

        // Log activity
        addActivity({
          type: 'new',
          icon: 'ClipboardList',
          message: `Onboarding tasks created for: ${deal.title}`,
          details: `${userName} created ${createdCount} onboarding tasks using "${template.name}" template`,
          sectionId: 'tasks',
        });

        return {
          success: true,
          taskCount: createdCount,
        };
      } catch (error: any) {
        console.error('Error creating onboarding tasks:', error);
        return {
          success: false,
          error: error.message || 'Failed to create onboarding tasks',
        };
      }
    },
    [selectedClient, authUser, addActivity, canCreateOnboarding, getTemplate]
  );

  return {
    getTemplates,
    getTemplate,
    canCreateOnboarding,
    getSuggestedTemplate,
    previewTasks,
    createOnboardingTasks,
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useClientOnboarding;
