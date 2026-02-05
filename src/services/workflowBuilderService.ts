// ============================================
// WORKFLOW BUILDER SERVICE v2.0
// Service layer for advanced workflow builder
// ============================================

import WORKFLOW_COMPONENT_LIBRARY, { WorkflowComponent, ComponentLibrary } from '../data/workflowComponentLibrary';
import WORKFLOW_TEMPLATES, { WorkflowTemplate } from '../data/workflowTemplates';
import axios from 'axios';
import { N8N_WEBHOOK_URL } from '../config/api';

// Use relative URL to go through Vite proxy (avoids CORS issues)
const API_BASE_URL = '';

export interface WorkflowBuilderConfig {
  user_id: string;
  agency_id: string;
}

export interface CreateWorkflowPayload {
  action: 'create_workflow';
  user_id: string;
  agency_id: string;
  workflow_name: string;
  workflow_config: any;
  category?: string;
  complexity?: string;
}

export interface GetComponentsPayload {
  action: 'get_components';
  user_id: string;
  agency_id: string;
  category?: string;
}

export interface GetTemplatesPayload {
  action: 'get_templates';
  user_id: string;
  agency_id: string;
  category?: string;
  complexity?: string;
}

export interface InstantiateTemplatePayload {
  action: 'instantiate_template';
  user_id: string;
  agency_id: string;
  template_id: string;
  workflow_name: string;
}

export class WorkflowBuilderService {
  private config: WorkflowBuilderConfig;

  constructor(config: WorkflowBuilderConfig) {
    this.config = config;
  }

  /**
   * Get all available workflow components
   */
  getComponents(category?: string): ComponentLibrary {
    let components = { ...WORKFLOW_COMPONENT_LIBRARY };

    if (category && category !== 'all') {
      components.triggers = components.triggers.filter(c => c.category === category);
      components.actions = components.actions.filter(c => c.category === category);
      components.logic = components.logic.filter(c => c.category === category);
      components.utilities = components.utilities.filter(c => c.category === category);
      components.integrations = components.integrations.filter(c => c.category === category);
    }

    return components;
  }

  /**
   * Get components by category
   */
  getComponentsByCategory(category: string): WorkflowComponent[] {
    const allComponents = [
      ...WORKFLOW_COMPONENT_LIBRARY.triggers,
      ...WORKFLOW_COMPONENT_LIBRARY.actions,
      ...WORKFLOW_COMPONENT_LIBRARY.logic,
      ...WORKFLOW_COMPONENT_LIBRARY.utilities,
      ...WORKFLOW_COMPONENT_LIBRARY.integrations
    ];

    return allComponents.filter(c => c.category === category);
  }

  /**
   * Get single component by ID
   */
  getComponentById(componentId: string): WorkflowComponent | undefined {
    const allComponents = [
      ...WORKFLOW_COMPONENT_LIBRARY.triggers,
      ...WORKFLOW_COMPONENT_LIBRARY.actions,
      ...WORKFLOW_COMPONENT_LIBRARY.logic,
      ...WORKFLOW_COMPONENT_LIBRARY.utilities,
      ...WORKFLOW_COMPONENT_LIBRARY.integrations
    ];

    return allComponents.find(c => c.id === componentId);
  }

  /**
   * Get all workflow templates
   */
  getTemplates(filters?: { category?: string; complexity?: string }): WorkflowTemplate[] {
    let templates = [...WORKFLOW_TEMPLATES];

    if (filters?.category && filters.category !== 'all') {
      templates = templates.filter(t => t.category === filters.category);
    }

    if (filters?.complexity && filters.complexity !== 'all') {
      templates = templates.filter(t => t.complexity === filters.complexity);
    }

    return templates;
  }

  /**
   * Get single template by ID
   */
  getTemplateById(templateId: string): WorkflowTemplate | undefined {
    return WORKFLOW_TEMPLATES.find(t => t.id === templateId);
  }

  /**
   * Create a new workflow via n8n
   */
  async createWorkflow(payload: Omit<CreateWorkflowPayload, 'user_id' | 'agency_id'>): Promise<any> {
    try {
      const response = await axios.post(`${N8N_WEBHOOK_URL}/workflow-builder/v2`, {
        action: 'create_workflow',
        user_id: this.config.user_id,
        agency_id: this.config.agency_id,
        ...payload
      });

      return response.data;
    } catch (error: any) {
      console.error('Error creating workflow:', error);
      throw new Error(error.response?.data?.error || 'Failed to create workflow');
    }
  }

  /**
   * Instantiate a workflow from template
   */
  async instantiateTemplate(templateId: string, workflowName: string): Promise<any> {
    try {
      const template = this.getTemplateById(templateId);

      if (!template) {
        throw new Error(`Template ${templateId} not found`);
      }

      const response = await axios.post(`${N8N_WEBHOOK_URL}/workflow-builder/v2`, {
        action: 'instantiate_template',
        user_id: this.config.user_id,
        agency_id: this.config.agency_id,
        template_id: templateId,
        workflow_name: workflowName
      });

      return response.data;
    } catch (error: any) {
      console.error('Error instantiating template:', error);
      throw new Error(error.response?.data?.error || 'Failed to instantiate template');
    }
  }

  /**
   * Validate workflow configuration
   */
  validateWorkflow(workflow: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check for required fields
    if (!workflow.name || workflow.name.trim() === '') {
      errors.push('Workflow name is required');
    }

    if (!workflow.nodes || workflow.nodes.length === 0) {
      errors.push('Workflow must have at least one node');
    }

    // Check for trigger
    const hasTrigger = workflow.nodes?.some((node: any) => node.type === 'trigger');
    if (!hasTrigger) {
      errors.push('Workflow must have a trigger node');
    }

    // Validate connections
    if (workflow.connections) {
      workflow.connections.forEach((conn: any, index: number) => {
        if (!conn.from_node || !conn.to_node) {
          errors.push(`Connection ${index + 1} is missing from_node or to_node`);
        }
      });
    }

    // Validate node configurations
    workflow.nodes?.forEach((node: any, index: number) => {
      const component = this.getComponentById(node.component_id);

      if (!component) {
        errors.push(`Node ${index + 1}: Unknown component type "${node.component_id}"`);
        return;
      }

      // Check required config fields
      Object.entries(component.config).forEach(([key, configDef]: [string, any]) => {
        if (configDef.required && (!node.config || !node.config[key])) {
          errors.push(`Node ${index + 1} (${component.name}): Missing required field "${key}"`);
        }
      });
    });

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Export workflow to n8n JSON format
   */
  exportToN8n(workflow: any): any {
    const n8nWorkflow = {
      name: workflow.name || 'Exported Workflow',
      nodes: workflow.nodes?.map((node: any, index: number) => {
        const component = this.getComponentById(node.component_id);

        return {
          id: node.id,
          name: node.name || component?.name || `Node ${index + 1}`,
          type: this.mapComponentToN8nType(node.component_id),
          typeVersion: 1,
          position: [node.position?.x || 0, node.position?.y || 0],
          parameters: node.config || {}
        };
      }) || [],
      connections: this.buildN8nConnections(workflow.connections || []),
      active: false,
      settings: {
        executionOrder: 'v1',
        saveManualExecutions: true
      },
      staticData: workflow.variables || {},
      tags: workflow.tags || [],
      triggerCount: 0,
      updatedAt: new Date().toISOString(),
      versionId: '2.0.0'
    };

    return n8nWorkflow;
  }

  /**
   * Import workflow from n8n JSON
   */
  importFromN8n(n8nWorkflow: any): any {
    return {
      name: n8nWorkflow.name,
      description: n8nWorkflow.description || '',
      category: 'custom',
      nodes: n8nWorkflow.nodes?.map((node: any) => ({
        id: node.id,
        type: this.mapN8nTypeToComponent(node.type),
        component_id: this.mapN8nTypeToComponent(node.type),
        name: node.name,
        position: {
          x: node.position?.[0] || 0,
          y: node.position?.[1] || 0
        },
        config: node.parameters || {}
      })) || [],
      connections: this.parseN8nConnections(n8nWorkflow.connections || {}),
      variables: n8nWorkflow.staticData || {},
      tags: n8nWorkflow.tags || []
    };
  }

  /**
   * Save workflow to backend
   */
  async saveWorkflow(workflow: any): Promise<any> {
    try {
      const response = await axios.post(`${API_BASE_URL}/workflows`, {
        ...workflow,
        user_id: this.config.user_id,
        agency_id: this.config.agency_id
      });

      return response.data;
    } catch (error: any) {
      console.error('Error saving workflow:', error);
      throw new Error(error.response?.data?.error || 'Failed to save workflow');
    }
  }

  /**
   * Execute workflow
   */
  async executeWorkflow(workflowId: string, inputData?: any): Promise<any> {
    try {
      const response = await axios.post(`${N8N_WEBHOOK_URL}/workflow-builder/v2`, {
        action: 'execute_workflow',
        user_id: this.config.user_id,
        agency_id: this.config.agency_id,
        workflow_id: workflowId,
        input_data: inputData || {}
      });

      return response.data;
    } catch (error: any) {
      console.error('Error executing workflow:', error);
      throw new Error(error.response?.data?.error || 'Failed to execute workflow');
    }
  }

  /**
   * Get workflow execution status
   */
  async getWorkflowStatus(workflowId: string): Promise<any> {
    try {
      const response = await axios.get(`${API_BASE_URL}/workflows/${workflowId}/status`);
      return response.data;
    } catch (error: any) {
      console.error('Error getting workflow status:', error);
      throw new Error(error.response?.data?.error || 'Failed to get workflow status');
    }
  }

  /**
   * Get workflow execution history
   */
  async getWorkflowHistory(workflowId: string, limit: number = 50): Promise<any> {
    try {
      const response = await axios.get(`${API_BASE_URL}/workflows/${workflowId}/history`, {
        params: { limit }
      });
      return response.data;
    } catch (error: any) {
      console.error('Error getting workflow history:', error);
      throw new Error(error.response?.data?.error || 'Failed to get workflow history');
    }
  }

  // Helper methods

  private mapComponentToN8nType(componentId: string): string {
    const mapping: Record<string, string> = {
      'webhook_trigger': 'n8n-nodes-base.webhook',
      'schedule_trigger': 'n8n-nodes-base.cron',
      'email_trigger': 'n8n-nodes-base.emailReadImap',
      'send_email': 'n8n-nodes-base.emailSend',
      'http_request': 'n8n-nodes-base.httpRequest',
      'database_operation': 'n8n-nodes-base.postgres',
      'condition': 'n8n-nodes-base.if',
      'switch': 'n8n-nodes-base.switch',
      'merge': 'n8n-nodes-base.merge',
      'split': 'n8n-nodes-base.splitInBatches',
      'delay': 'n8n-nodes-base.wait',
      'loop': 'n8n-nodes-base.splitInBatches',
      'function': 'n8n-nodes-base.code',
      'set_variable': 'n8n-nodes-base.set',
      'ai_gpt_analysis': 'n8n-nodes-base.openAi'
    };

    return mapping[componentId] || 'n8n-nodes-base.noOp';
  }

  private mapN8nTypeToComponent(n8nType: string): string {
    const mapping: Record<string, string> = {
      'n8n-nodes-base.webhook': 'webhook_trigger',
      'n8n-nodes-base.cron': 'schedule_trigger',
      'n8n-nodes-base.emailReadImap': 'email_trigger',
      'n8n-nodes-base.emailSend': 'send_email',
      'n8n-nodes-base.httpRequest': 'http_request',
      'n8n-nodes-base.postgres': 'database_operation',
      'n8n-nodes-base.if': 'condition',
      'n8n-nodes-base.switch': 'switch',
      'n8n-nodes-base.merge': 'merge',
      'n8n-nodes-base.splitInBatches': 'split',
      'n8n-nodes-base.wait': 'delay',
      'n8n-nodes-base.code': 'function',
      'n8n-nodes-base.set': 'set_variable',
      'n8n-nodes-base.openAi': 'ai_gpt_analysis'
    };

    return mapping[n8nType] || 'function';
  }

  private buildN8nConnections(connections: any[]): any {
    const n8nConnections: any = {};

    connections.forEach((conn: any) => {
      if (!n8nConnections[conn.from_node]) {
        n8nConnections[conn.from_node] = { main: [[]] };
      }

      if (!n8nConnections[conn.from_node].main[conn.from_output || 0]) {
        n8nConnections[conn.from_node].main[conn.from_output || 0] = [];
      }

      n8nConnections[conn.from_node].main[conn.from_output || 0].push({
        node: conn.to_node,
        type: 'main',
        index: conn.to_input || 0
      });
    });

    return n8nConnections;
  }

  private parseN8nConnections(n8nConnections: any): any[] {
    const connections: any[] = [];

    Object.entries(n8nConnections).forEach(([fromNode, nodeConns]: [string, any]) => {
      if (nodeConns.main) {
        nodeConns.main.forEach((outputConns: any[], outputIndex: number) => {
          outputConns?.forEach((conn: any) => {
            connections.push({
              from_node: fromNode,
              from_output: outputIndex,
              to_node: conn.node,
              to_input: conn.index || 0
            });
          });
        });
      }
    });

    return connections;
  }
}

export default WorkflowBuilderService;
