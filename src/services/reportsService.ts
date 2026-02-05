/**
 * Reports Service
 * Connects frontend to reports backend APIs
 */

import { getAuthToken } from '../utils/authStorage';

// Use relative URL to go through Vite proxy (avoids CORS issues)
const API_BASE_URL = '/api';

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  supportedFormats: string[];
  estimatedTime: string;
}

export interface Report {
  id: string;
  user_id: string;
  agency_id?: string;
  report_name: string;
  report_type: string;
  config: any;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  format: string;
  file_url?: string;
  file_path?: string;
  generated_at?: string;
  expires_at?: string;
  created_at: string;
}

export interface ScheduledReport {
  id: string;
  user_id: string;
  agency_id?: string;
  report_name: string;
  report_type: string;
  schedule_type: 'daily' | 'weekly' | 'monthly' | 'custom';
  schedule_config: any;
  delivery_method: string;
  delivery_config: any;
  format: string;
  is_active: boolean;
  next_run_at?: string;
  last_run_at?: string;
  created_at: string;
}

class ReportsService {
  private getAuthTokenValue(): string {
    return getAuthToken() || '';
  }

  private async fetchAPI(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAuthTokenValue()}`,
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
  }

  /**
   * Get list of available report templates
   */
  async getTemplates(): Promise<ReportTemplate[]> {
    const response = await this.fetchAPI('/reports/templates');
    return response.data;
  }

  /**
   * Generate a new report
   */
  async generateReport(params: {
    userId: string;
    teamId?: string;
    reportType: string;
    reportName: string;
    config?: any;
    format?: 'pdf' | 'excel' | 'csv' | 'json';
  }): Promise<{ reportId: string; status: string; message: string; downloadUrl?: string; fileUrl?: string }> {
    const response = await this.fetchAPI('/reports/generate', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    return response.data;
  }

  /**
   * Get specific report details
   */
  async getReport(reportId: string): Promise<Report> {
    const response = await this.fetchAPI(`/reports/${reportId}`);
    return response.data;
  }

  /**
   * List all reports for a user
   */
  async listReports(userId: string, limit: number = 50): Promise<Report[]> {
    const queryParams = new URLSearchParams({
      userId,
      limit: limit.toString(),
    });

    const response = await this.fetchAPI(`/reports/list/all?${queryParams}`);
    return response.data;
  }

  /**
   * Delete a report
   */
  async deleteReport(reportId: string): Promise<void> {
    await this.fetchAPI(`/reports/${reportId}`, {
      method: 'DELETE',
    });
  }

  /**
   * Schedule a recurring report
   */
  async scheduleReport(params: {
    userId: string;
    teamId?: string;
    reportName: string;
    reportType: string;
    scheduleType: 'daily' | 'weekly' | 'monthly' | 'custom';
    scheduleConfig?: any;
    deliveryConfig: {
      email: string | string[];
      subject?: string;
    };
    format?: 'pdf' | 'excel' | 'csv' | 'json';
  }): Promise<ScheduledReport> {
    const response = await this.fetchAPI('/reports/schedule', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    return response.data;
  }

  /**
   * List all scheduled reports for a user
   */
  async listScheduledReports(userId: string): Promise<ScheduledReport[]> {
    const queryParams = new URLSearchParams({ userId });

    const response = await this.fetchAPI(`/reports/scheduled/all?${queryParams}`);
    return response.data;
  }

  /**
   * Update a scheduled report
   */
  async updateSchedule(scheduleId: string, updates: Partial<ScheduledReport>): Promise<ScheduledReport> {
    const response = await this.fetchAPI(`/reports/schedule/${scheduleId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });

    return response.data;
  }

  /**
   * Cancel a scheduled report
   */
  async cancelSchedule(scheduleId: string): Promise<void> {
    await this.fetchAPI(`/reports/schedule/${scheduleId}`, {
      method: 'DELETE',
    });
  }

  /**
   * Download report file
   */
  async downloadReport(reportUrl: string, filename: string): Promise<void> {
    try {
      const response = await fetch(reportUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download error:', error);
      throw error;
    }
  }

  /**
   * Poll report status until completed
   */
  async pollReportStatus(
    reportId: string,
    onProgress?: (status: string) => void,
    maxAttempts: number = 60,
    intervalMs: number = 2000
  ): Promise<Report> {
    let attempts = 0;

    return new Promise((resolve, reject) => {
      const poll = async () => {
        try {
          const report = await this.getReport(reportId);

          if (onProgress) {
            onProgress(report.status);
          }

          if (report.status === 'completed') {
            resolve(report);
            return;
          }

          if (report.status === 'failed') {
            reject(new Error('Report generation failed'));
            return;
          }

          attempts++;
          if (attempts >= maxAttempts) {
            reject(new Error('Report generation timeout'));
            return;
          }

          setTimeout(poll, intervalMs);
        } catch (error) {
          reject(error);
        }
      };

      poll();
    });
  }
}

export const reportsService = new ReportsService();
