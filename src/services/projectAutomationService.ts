import axios from 'axios';
import { getAuthToken, getAuthHeaders, setAuthToken, clearAuthToken } from '../utils/authStorage';

// Use relative URL to go through Vite proxy (avoids CORS issues)
const API_BASE_URL = '/api';

export interface Project {
  id: string;
  name: string;
  client_id: string;
  client?: {
    name: string;
    email: string;
  };
  description: string;
  project_type: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  budget: number;
  currency: string;
  start_date: string;
  end_date: string;
  estimated_hours: number;
  actual_hours: number;
  completion_percentage: number;
  created_by: string;
  assigned_pm: string;
  assigned_pm_name?: string;
  tags: string[];
  is_billable: boolean;
  hourly_rate?: number;
  team_members: any[];
  tasks?: any[];
  created_at: string;
  updated_at: string;
}

export interface StatusChangePayload {
  new_status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  reason?: string;
}

export interface AutomationHistory {
  id: string;
  project_id: string;
  event_type: string;
  old_status: string;
  new_status: string;
  actions_executed: number;
  notifications_sent: number;
  alerts_created: number;
  executed_at: string;
  success: boolean;
}

export interface AutomationStats {
  project_id: string;
  total_automations: number;
  successful_automations: number;
  failed_automations: number;
  last_automation: string;
  actions_executed: {
    time_tracking: number;
    billing: number;
    notifications: number;
    alerts: number;
  };
  status_changes: Array<{
    from: string;
    to: string;
    date: string;
  }>;
}

class ProjectAutomationService {
  private getAuthHeader() {
    const token = getAuthToken();
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Get all projects
   */
  async getProjects(filters?: {
    status?: string;
    priority?: string;
    client_id?: string;
    assigned_pm?: string;
  }): Promise<Project[]> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params.append(key, value);
        });
      }

      const response = await axios.get(
        `${API_BASE_URL}/projects?${params.toString()}`,
        { headers: this.getAuthHeader() }
      );

      return response.data.projects;
    } catch (error) {
      console.error('Error fetching projects:', error);
      throw error;
    }
  }

  /**
   * Get single project by ID
   */
  async getProject(projectId: string): Promise<Project> {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/projects/${projectId}`,
        { headers: this.getAuthHeader() }
      );

      return response.data.project;
    } catch (error) {
      console.error('Error fetching project:', error);
      throw error;
    }
  }

  /**
   * Create new project
   */
  async createProject(projectData: Partial<Project>): Promise<Project> {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/projects`,
        projectData,
        { headers: this.getAuthHeader() }
      );

      return response.data.project;
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  }

  /**
   * Update project status (triggers automation workflow)
   */
  async updateProjectStatus(
    projectId: string,
    payload: StatusChangePayload
  ): Promise<{
    project: Project;
    automation: any;
  }> {
    try {
      const response = await axios.patch(
        `${API_BASE_URL}/projects/${projectId}/status`,
        payload,
        { headers: this.getAuthHeader() }
      );

      return {
        project: response.data.project,
        automation: response.data.automation
      };
    } catch (error) {
      console.error('Error updating project status:', error);
      throw error;
    }
  }

  /**
   * Get automation history for a project
   */
  async getAutomationHistory(
    projectId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<{
    history: AutomationHistory[];
    total: number;
  }> {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/projects/${projectId}/automation-history?limit=${limit}&offset=${offset}`,
        { headers: this.getAuthHeader() }
      );

      return {
        history: response.data.history,
        total: response.data.total
      };
    } catch (error) {
      console.error('Error fetching automation history:', error);
      throw error;
    }
  }

  /**
   * Get automation statistics for a project
   */
  async getAutomationStats(projectId: string): Promise<AutomationStats> {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/projects/${projectId}/automation-stats`,
        { headers: this.getAuthHeader() }
      );

      return response.data;
    } catch (error) {
      console.error('Error fetching automation stats:', error);
      // Return default stats on error
      return {
        project_id: projectId,
        total_automations: 0,
        successful_automations: 0,
        failed_automations: 0,
        last_automation: '',
        actions_executed: {
          time_tracking: 0,
          billing: 0,
          notifications: 0,
          alerts: 0
        },
        status_changes: []
      };
    }
  }

  /**
   * Test webhook connection
   */
  async testWebhookConnection(): Promise<boolean> {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/projects/webhook/test`,
        { headers: this.getAuthHeader() }
      );

      return response.data.success;
    } catch (error) {
      console.error('Webhook connection test failed:', error);
      return false;
    }
  }
}

export const projectAutomationService = new ProjectAutomationService();
