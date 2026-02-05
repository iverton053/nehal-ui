/**
 * Report Scheduler Service
 *
 * Frontend service for report generation and scheduling API endpoints.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Report Types
export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  supportedFormats: string[];
  estimatedTime: string;
}

export interface Report {
  _id: string;
  name: string;
  type: string;
  format: 'pdf' | 'excel' | 'csv' | 'json';
  status: 'generating' | 'completed' | 'failed';
  config?: {
    date_range?: {
      start_date: string;
      end_date: string;
      preset?: string;
    };
    filters?: Record<string, any>;
    metrics?: string[];
    includeCharts?: boolean;
    includeTables?: boolean;
    includeInsights?: boolean;
  };
  generated_by: string;
  generated_at?: string;
  file_path?: string;
  file_size?: number;
  download_url?: string;
  download_count?: number;
  expires_at?: string;
  createdAt: string;
  updatedAt: string;
}

// Scheduled Report Types
export interface ScheduledReport {
  _id: string;
  userId: string;
  name: string;
  type: 'campaign_performance' | 'budget_summary' | 'audience_insights' | 'conversion_report' | 'custom';
  frequency: 'daily' | 'weekly' | 'monthly';
  schedule: {
    dayOfWeek?: number;
    dayOfMonth?: number;
    hour: number;
    timezone: string;
  };
  recipients: string[];
  filters?: {
    campaigns?: string[];
    platforms?: string[];
    dateRange?: string;
  };
  format: 'pdf' | 'csv' | 'excel';
  isActive: boolean;
  lastSent?: string;
  nextRun?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScheduledReportData {
  name: string;
  type: string;
  frequency: string;
  schedule: {
    dayOfWeek?: number;
    dayOfMonth?: number;
    hour: number;
    timezone: string;
  };
  recipients: string[];
  filters?: {
    campaigns?: string[];
    platforms?: string[];
    dateRange?: string;
  };
  format?: string;
}

export interface GenerateReportData {
  reportType: string;
  reportName: string;
  format?: string;
  config?: {
    dateRange?: {
      start: string;
      end: string;
    };
    filters?: Record<string, any>;
    includeCharts?: boolean;
    includeTables?: boolean;
    includeInsights?: boolean;
    sections?: string[];
  };
  metrics?: Record<string, any>;
}

class ReportSchedulerService {
  private static instance: ReportSchedulerService;

  public static getInstance(): ReportSchedulerService {
    if (!ReportSchedulerService.instance) {
      ReportSchedulerService.instance = new ReportSchedulerService();
    }
    return ReportSchedulerService.instance;
  }

  // ==================== REPORTS ====================

  // Get report templates
  async getTemplates(): Promise<ReportTemplate[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/reports/templates`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch templates');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching templates:', error);
      throw error;
    }
  }

  // Generate a report
  async generateReport(userId: string, reportData: GenerateReportData): Promise<{
    reportId: string;
    status: string;
    downloadUrl?: string;
  }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/reports/generate`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ userId, ...reportData })
        }
      );

      if (!response.ok) throw new Error('Failed to generate report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  }

  // Get single report
  async getReport(reportId: string): Promise<Report> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/reports/${reportId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching report:', error);
      throw error;
    }
  }

  // Get all reports for user
  async getReports(userId: string, limit?: number): Promise<Report[]> {
    try {
      const queryParams = new URLSearchParams({ userId });
      if (limit) queryParams.append('limit', String(limit));

      const response = await fetch(
        `${API_BASE_URL}/reports/list/all?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch reports');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching reports:', error);
      throw error;
    }
  }

  // Delete a report
  async deleteReport(reportId: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/reports/${reportId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to delete report');
    } catch (error) {
      console.error('Error deleting report:', error);
      throw error;
    }
  }

  // Download report
  async downloadReport(reportId: string): Promise<Blob> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/reports/${reportId}/download`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to download report');
      return await response.blob();
    } catch (error) {
      console.error('Error downloading report:', error);
      throw error;
    }
  }

  // ==================== SCHEDULED REPORTS ====================

  // Get all scheduled reports
  async getScheduledReports(): Promise<ScheduledReport[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/scheduled-reports`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch scheduled reports');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching scheduled reports:', error);
      throw error;
    }
  }

  // Get single scheduled report
  async getScheduledReport(reportId: string): Promise<ScheduledReport> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/scheduled-reports/${reportId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch scheduled report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching scheduled report:', error);
      throw error;
    }
  }

  // Create scheduled report
  async createScheduledReport(reportData: CreateScheduledReportData): Promise<ScheduledReport> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/scheduled-reports`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(reportData)
        }
      );

      if (!response.ok) throw new Error('Failed to create scheduled report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error creating scheduled report:', error);
      throw error;
    }
  }

  // Update scheduled report
  async updateScheduledReport(reportId: string, updates: Partial<CreateScheduledReportData & { isActive: boolean }>): Promise<ScheduledReport> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/scheduled-reports/${reportId}`,
        {
          method: 'PUT',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) throw new Error('Failed to update scheduled report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error updating scheduled report:', error);
      throw error;
    }
  }

  // Delete scheduled report
  async deleteScheduledReport(reportId: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/scheduled-reports/${reportId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to delete scheduled report');
    } catch (error) {
      console.error('Error deleting scheduled report:', error);
      throw error;
    }
  }

  // Send scheduled report immediately
  async sendScheduledReportNow(reportId: string): Promise<{ sentTo: string[]; sentAt: string }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/scheduled-reports/${reportId}/send`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to send report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error sending report:', error);
      throw error;
    }
  }
}

export const reportSchedulerService = ReportSchedulerService.getInstance();
export default reportSchedulerService;
