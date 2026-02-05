/**
 * Time Tracking Service
 * Handles API calls for time entry management
 */

import { apiClient } from './api';

export interface TimeEntry {
  id: string;
  userId: string;
  description: string;
  hours: number;
  date: string;
  relatedTo: {
    entityType: 'Project' | 'Task' | 'Contact' | 'Campaign';
    entityId: string | { _id: string; name?: string; title?: string };
  };
  performedBy: string;
  isBillable: boolean;
  hourlyRate?: number;
  billedAmount?: number;
  billingStatus: 'unbilled' | 'billed' | 'paid' | 'non_billable';
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  category?: string;
  tags: string[];
  internalNotes?: string;
  clientNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimeEntrySummary {
  today: { totalHours: number; billableHours: number; entries: number };
  week: { totalHours: number; billableHours: number; entries: number };
  month: { totalHours: number; billableHours: number; billedAmount: number; entries: number };
}

export interface TimeEntryTotals {
  totalHours: number;
  totalBillable: number;
  totalBilledAmount: number;
  unbilledAmount: number;
}

class TimeTrackingService {
  /**
   * Get time entries
   */
  async getEntries(params?: {
    startDate?: string;
    endDate?: string;
    status?: string;
    billingStatus?: string;
    clientId?: string;
    limit?: number;
    skip?: number;
  }): Promise<{
    data: TimeEntry[];
    pagination: { total: number; limit: number; skip: number };
    totals: TimeEntryTotals;
  }> {
    const response = await apiClient.get('/api/time-tracking', { params });
    return response.data;
  }

  /**
   * Get time tracking summary
   */
  async getSummary(): Promise<TimeEntrySummary> {
    const response = await apiClient.get('/api/time-tracking/summary');
    return response.data.data;
  }

  /**
   * Get single time entry
   */
  async getEntry(id: string): Promise<TimeEntry> {
    const response = await apiClient.get(`/api/time-tracking/${id}`);
    return response.data.data;
  }

  /**
   * Create a new time entry
   */
  async createEntry(data: {
    description: string;
    hours: number;
    date: string;
    relatedTo: { entityType: string; entityId: string };
    isBillable?: boolean;
    hourlyRate?: number;
    category?: string;
    tags?: string[];
    internalNotes?: string;
    clientNotes?: string;
  }): Promise<TimeEntry> {
    const response = await apiClient.post('/api/time-tracking', data);
    return response.data.data;
  }

  /**
   * Update a time entry
   */
  async updateEntry(id: string, data: Partial<TimeEntry>): Promise<TimeEntry> {
    const response = await apiClient.put(`/api/time-tracking/${id}`, data);
    return response.data.data;
  }

  /**
   * Delete a time entry
   */
  async deleteEntry(id: string): Promise<void> {
    await apiClient.delete(`/api/time-tracking/${id}`);
  }

  /**
   * Submit time entry for approval
   */
  async submitEntry(id: string): Promise<TimeEntry> {
    const response = await apiClient.patch(`/api/time-tracking/${id}/submit`);
    return response.data.data;
  }

  /**
   * Approve a time entry
   */
  async approveEntry(id: string): Promise<TimeEntry> {
    const response = await apiClient.patch(`/api/time-tracking/${id}/approve`);
    return response.data.data;
  }
}

export const timeTrackingService = new TimeTrackingService();
export default timeTrackingService;
