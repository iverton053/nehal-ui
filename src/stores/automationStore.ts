import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import axios from 'axios';
import {
  AutomationWorkflow,
  WorkflowTemplate,
  WorkflowExecution,
  WorkflowAnalytics,
  CreateWorkflowRequest,
  UpdateWorkflowRequest,
  WorkflowExecutionRequest
} from '../types/automation';
import { analytics } from '../services/analytics';
import { useCustomAuthStore } from './customAuthStore';
import { trackAutomation } from '../utils/historyTracking';

// Use relative URLs to work with nginx proxy
const API_BASE_URL = '';

interface AutomationStore {
  // State
  workflows: AutomationWorkflow[];
  templates: WorkflowTemplate[];
  executions: WorkflowExecution[];
  analytics: WorkflowAnalytics | null;
  isLoading: boolean;
  error: string | null;
  selectedWorkflow: AutomationWorkflow | null;
  
  // Actions
  setWorkflows: (workflows: AutomationWorkflow[]) => void;
  setTemplates: (templates: WorkflowTemplate[]) => void;
  setExecutions: (executions: WorkflowExecution[]) => void;
  setAnalytics: (analytics: WorkflowAnalytics) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedWorkflow: (workflow: AutomationWorkflow | null) => void;
  
  // Workflow Management
  createWorkflow: (request: CreateWorkflowRequest) => Promise<AutomationWorkflow>;
  updateWorkflow: (id: string, request: UpdateWorkflowRequest) => Promise<AutomationWorkflow>;
  deleteWorkflow: (id: string) => Promise<void>;
  executeWorkflow: (request: WorkflowExecutionRequest) => Promise<WorkflowExecution>;
  duplicateWorkflow: (id: string) => Promise<AutomationWorkflow>;
  
  // Template Management  
  useTemplate: (templateId: string) => Promise<AutomationWorkflow>;
  
  // Analytics
  fetchAnalytics: (timeRange: string) => Promise<void>;
  
  // Utility
  clearError: () => void;
  reset: () => void;
}


export const useAutomationStore = create<AutomationStore>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        workflows: [],
        templates: [],
        executions: [],
        analytics: null,
        isLoading: false,
        error: null,
        selectedWorkflow: null,

        // State setters
        setWorkflows: (workflows) => set({ workflows }),
        setTemplates: (templates) => set({ templates }),
        setExecutions: (executions) => set({ executions }),
        setAnalytics: (analytics) => set({ analytics }),
        setLoading: (isLoading) => set({ isLoading }),
        setError: (error) => set({ error }),
        setSelectedWorkflow: (selectedWorkflow) => set({ selectedWorkflow }),

        // Workflow Management
        createWorkflow: async (request: CreateWorkflowRequest) => {
          set({ isLoading: true, error: null });
          try {
            const response = await axios.post(`${API_BASE_URL}/workflows`, {
              ...request,
              created_by: useCustomAuthStore.getState().user?.id || 'anonymous'
            });
            const newWorkflow: AutomationWorkflow = response.data.data;

            const { workflows } = get();
            set({ workflows: [...workflows, newWorkflow], isLoading: false });

            // Track workflow creation in history
            trackAutomation(newWorkflow.id, newWorkflow.name, 'created', {
              metadata: {
                category: newWorkflow.category,
                trigger: newWorkflow.trigger,
                description: newWorkflow.description,
                tags: newWorkflow.tags
              }
            });

            return newWorkflow;
          } catch (error) {
            set({
              error: error instanceof Error ? error.message : 'Failed to create workflow',
              isLoading: false
            });
            throw error;
          }
        },

        updateWorkflow: async (id: string, request: UpdateWorkflowRequest) => {
          set({ isLoading: true, error: null });
          try {
            await new Promise(resolve => setTimeout(resolve, 800));

            const { workflows } = get();
            const originalWorkflow = workflows.find(w => w.id === id);

            const updatedWorkflows = workflows.map(workflow =>
              workflow.id === id
                ? {
                    ...workflow,
                    ...request,
                    updated_at: new Date().toISOString()
                  }
                : workflow
            );

            const updatedWorkflow = updatedWorkflows.find(w => w.id === id);
            if (!updatedWorkflow) {
              throw new Error('Workflow not found');
            }

            set({ workflows: updatedWorkflows, isLoading: false });

            // Track workflow update in history with changes
            if (originalWorkflow) {
              const changes: Array<{ field: string; oldValue: any; newValue: any }> = [];

              if (request.name && request.name !== originalWorkflow.name) {
                changes.push({ field: 'name', oldValue: originalWorkflow.name, newValue: request.name });
              }
              if (request.description && request.description !== originalWorkflow.description) {
                changes.push({ field: 'description', oldValue: originalWorkflow.description, newValue: request.description });
              }
              if (request.status && request.status !== originalWorkflow.status) {
                changes.push({ field: 'status', oldValue: originalWorkflow.status, newValue: request.status });
              }
              if (request.trigger && request.trigger !== originalWorkflow.trigger) {
                changes.push({ field: 'trigger', oldValue: originalWorkflow.trigger, newValue: request.trigger });
              }

              if (changes.length > 0) {
                trackAutomation(updatedWorkflow.id, updatedWorkflow.name, 'updated', {
                  changes,
                  metadata: {
                    changedFields: changes.map(c => c.field),
                    category: updatedWorkflow.category
                  }
                });
              }
            }

            return updatedWorkflow;
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to update workflow',
              isLoading: false 
            });
            throw error;
          }
        },

        deleteWorkflow: async (id: string) => {
          set({ isLoading: true, error: null });
          try {
            await new Promise(resolve => setTimeout(resolve, 500));

            const { workflows } = get();
            const workflowToDelete = workflows.find(w => w.id === id);
            const filteredWorkflows = workflows.filter(w => w.id !== id);

            set({
              workflows: filteredWorkflows,
              selectedWorkflow: get().selectedWorkflow?.id === id ? null : get().selectedWorkflow,
              isLoading: false
            });

            // Track workflow deletion in history
            if (workflowToDelete) {
              trackAutomation(workflowToDelete.id, workflowToDelete.name, 'deleted', {
                metadata: {
                  category: workflowToDelete.category,
                  executionCount: workflowToDelete.execution_count,
                  successRate: workflowToDelete.success_rate
                }
              });
            }
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to delete workflow',
              isLoading: false 
            });
            throw error;
          }
        },

        executeWorkflow: async (request: WorkflowExecutionRequest) => {
          set({ isLoading: true, error: null });
          try {
            const { workflows } = get();
            const workflow = workflows.find(w => w.id === request.workflow_id);
            if (!workflow) {
              throw new Error('Workflow not found');
            }

            const response = await axios.post(`${API_BASE_URL}/workflows/${request.workflow_id}/execute`, request);
            const execution: WorkflowExecution = response.data.data;

            // Update workflow execution count
            const updatedWorkflows = workflows.map(w =>
              w.id === request.workflow_id
                ? {
                    ...w,
                    execution_count: w.execution_count + 1,
                    last_execution: execution.completed_at
                  }
                : w
            );

            const { executions } = get();
            set({
              executions: [execution, ...executions],
              workflows: updatedWorkflows,
              isLoading: false
            });

            // Track workflow execution
            analytics.workflowExecuted({
              workflowId: execution.workflow_id,
              workflowName: execution.workflow_name,
              status: execution.status,
              duration: execution.duration,
              source: execution.execution_context.source
            });

            // Track workflow execution in history
            trackAutomation(execution.workflow_id, execution.workflow_name, 'executed', {
              status: execution.status === 'completed' ? 'success' : 'error',
              duration: execution.duration,
              metadata: {
                executionId: execution.id,
                actionsCompleted: execution.actions_completed,
                actionsFailed: execution.actions_failed,
                source: execution.execution_context.source,
                triggerData: execution.trigger_data
              }
            });

            return execution;
          } catch (error) {
            set({
              error: error instanceof Error ? error.message : 'Failed to execute workflow',
              isLoading: false
            });
            throw error;
          }
        },

        duplicateWorkflow: async (id: string) => {
          set({ isLoading: true, error: null });
          try {
            await new Promise(resolve => setTimeout(resolve, 600));
            
            const { workflows } = get();
            const originalWorkflow = workflows.find(w => w.id === id);
            if (!originalWorkflow) {
              throw new Error('Workflow not found');
            }

            const duplicatedWorkflow: AutomationWorkflow = {
              ...originalWorkflow,
              id: `workflow_${Date.now()}`,
              name: `${originalWorkflow.name} (Copy)`,
              status: 'draft',
              execution_count: 0,
              success_rate: 0,
              last_execution: undefined,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            };

            set({ 
              workflows: [...workflows, duplicatedWorkflow],
              isLoading: false 
            });
            
            return duplicatedWorkflow;
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to duplicate workflow',
              isLoading: false 
            });
            throw error;
          }
        },

        useTemplate: async (templateId: string) => {
          set({ isLoading: true, error: null });
          try {
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const { templates } = get();
            const template = templates.find(t => t.id === templateId);
            if (!template) {
              throw new Error('Template not found');
            }

            const workflowFromTemplate: AutomationWorkflow = {
              id: `workflow_${Date.now()}`,
              name: `${template.name} (From Template)`,
              description: template.description,
              status: 'draft',
              trigger: template.trigger,
              category: template.category,
              steps: template.steps.map((step, index) => ({
                ...step,
                id: `step_${Date.now()}_${index}`
              })),
              variables: template.variables,
              settings: {
                timeout: 300,
                retry_count: 3,
                retry_delay: 5,
                error_handling: 'notify'
              },
              execution_count: 0,
              success_rate: 0,
              created_by: useCustomAuthStore.getState().user?.id || 'anonymous',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              tags: template.tags,
              n8n_compatible: true
            };

            const { workflows } = get();
            set({ 
              workflows: [...workflows, workflowFromTemplate],
              isLoading: false 
            });
            
            return workflowFromTemplate;
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to create workflow from template',
              isLoading: false 
            });
            throw error;
          }
        },

        fetchAnalytics: async (timeRange: string) => {
          set({ isLoading: true, error: null });
          try {
            const response = await axios.get(`${API_BASE_URL}/workflows/analytics`, {
              params: { timeRange }
            });
            set({ analytics: response.data.data, isLoading: false });
          } catch (error) {
            set({
              error: error instanceof Error ? error.message : 'Failed to fetch analytics',
              isLoading: false
            });
            throw error;
          }
        },

        // Utility functions
        clearError: () => set({ error: null }),

        reset: () => set({
          workflows: [],
          templates: [],
          executions: [],
          analytics: null,
          isLoading: false,
          error: null,
          selectedWorkflow: null
        })
      }),
      {
        name: 'automation-storage',
        partialize: (state) => ({
          workflows: state.workflows,
          executions: state.executions
        })
      }
    ),
    { name: 'AutomationStore' }
  )
);