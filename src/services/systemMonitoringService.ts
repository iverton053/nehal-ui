/**
 * System Monitoring Service
 *
 * Frontend service for system health, monitoring, and backup API endpoints.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Health Types
export interface SystemHealth {
  uptime: string;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  activeUsers: number;
  lastUpdated: string;
  status: 'healthy' | 'warning' | 'critical';
  services: Array<{
    name: string;
    status: 'online' | 'offline' | 'degraded';
  }>;
  nodeVersion: string;
  platform: string;
  hostname: string;
}

export interface SystemLog {
  timestamp: string;
  level: string;
  message: string;
  source: string;
}

export interface Backup {
  id: string;
  timestamp: string;
  size: string;
  status: 'completed' | 'failed' | 'in_progress';
  type: 'manual' | 'scheduled';
}

export interface SystemMetrics {
  process: {
    pid: number;
    uptime: number;
    memoryUsage: {
      rss: number;
      heapTotal: number;
      heapUsed: number;
      external: number;
    };
  };
  system: {
    platform: string;
    arch: string;
    cpus: number;
    totalMemory: number;
    freeMemory: number;
    loadAverage: number[];
  };
  timestamp: string;
}

// Monitoring Types
export interface MonitoringHealthSummary {
  status: 'healthy' | 'warning' | 'critical';
  metrics: {
    cpu: number;
    memory: number;
    disk: number;
    uptime: number;
  };
  services: Array<{
    name: string;
    status: string;
    responseTime?: number;
  }>;
  alerts: number;
}

export interface MonitoringMetrics {
  cpu: number;
  memory: number;
  disk: number;
  networkIn: number;
  networkOut: number;
  activeConnections: number;
  requestsPerMinute: number;
  errorRate: number;
  averageResponseTime: number;
  timestamp: string;
}

export interface MonitoringAlert {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  triggeredAt: string;
  acknowledged: boolean;
}

// Health Check Types
export interface HealthCheck {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    database: ServiceCheck;
    redis: ServiceCheck;
    memory: ServiceCheck;
    disk: ServiceCheck;
  };
  metrics?: {
    memoryUsage: {
      rss: number;
      heapTotal: number;
      heapUsed: number;
      external: number;
    };
    cpuLoad: number[];
  };
}

export interface ServiceCheck {
  status: 'healthy' | 'unhealthy' | 'degraded';
  responseTime?: number;
  message?: string;
  details?: Record<string, any>;
}

class SystemMonitoringService {
  private static instance: SystemMonitoringService;

  public static getInstance(): SystemMonitoringService {
    if (!SystemMonitoringService.instance) {
      SystemMonitoringService.instance = new SystemMonitoringService();
    }
    return SystemMonitoringService.instance;
  }

  // ==================== SYSTEM ====================

  // Get system health
  async getSystemHealth(): Promise<SystemHealth> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/system/health`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch system health');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching system health:', error);
      throw error;
    }
  }

  // Get system logs
  async getSystemLogs(level?: string, limit?: number): Promise<{
    logs: SystemLog[];
    total: number;
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (level) queryParams.append('level', level);
      if (limit) queryParams.append('limit', String(limit));

      const response = await fetch(
        `${API_BASE_URL}/system/logs?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch system logs');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching system logs:', error);
      throw error;
    }
  }

  // Trigger backup
  async triggerBackup(): Promise<{ backupId: string; message: string }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/system/backup`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to trigger backup');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error triggering backup:', error);
      throw error;
    }
  }

  // Get backup history
  async getBackups(limit?: number): Promise<{
    backups: Backup[];
    total: number;
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (limit) queryParams.append('limit', String(limit));

      const response = await fetch(
        `${API_BASE_URL}/system/backups?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch backups');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching backups:', error);
      throw error;
    }
  }

  // Restore from backup
  async restoreBackup(backupId: string): Promise<{ message: string }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/system/backups/${backupId}/restore`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to restore backup');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error restoring backup:', error);
      throw error;
    }
  }

  // Delete backup
  async deleteBackup(backupId: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/system/backups/${backupId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to delete backup');
    } catch (error) {
      console.error('Error deleting backup:', error);
      throw error;
    }
  }

  // Get system metrics
  async getSystemMetrics(): Promise<SystemMetrics> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/system/metrics`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch system metrics');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching system metrics:', error);
      throw error;
    }
  }

  // ==================== MONITORING ====================

  // Get monitoring health summary
  async getMonitoringHealth(): Promise<MonitoringHealthSummary> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/monitoring`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch monitoring health');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching monitoring health:', error);
      throw error;
    }
  }

  // Get monitoring metrics
  async getMonitoringMetrics(): Promise<MonitoringMetrics> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/monitoring/metrics`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch monitoring metrics');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching monitoring metrics:', error);
      throw error;
    }
  }

  // Get metrics history
  async getMetricsHistory(): Promise<MonitoringMetrics[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/monitoring/history`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch metrics history');
      const data = await response.json();
      return data.data.history;
    } catch (error) {
      console.error('Error fetching metrics history:', error);
      throw error;
    }
  }

  // Get monitoring alerts
  async getMonitoringAlerts(): Promise<MonitoringAlert[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/monitoring/alerts`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch monitoring alerts');
      const data = await response.json();
      return data.data.alerts;
    } catch (error) {
      console.error('Error fetching monitoring alerts:', error);
      throw error;
    }
  }

  // Acknowledge monitoring alert
  async acknowledgeMonitoringAlert(type: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/monitoring/alerts/${type}/acknowledge`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to acknowledge alert');
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      throw error;
    }
  }

  // ==================== HEALTH CHECK ====================

  // Get comprehensive health check
  async getHealthCheck(verbose?: boolean): Promise<HealthCheck> {
    try {
      const queryParams = verbose ? '?verbose=true' : '';
      const response = await fetch(
        `${API_BASE_URL}/health${queryParams}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching health check:', error);
      throw error;
    }
  }

  // Get liveness status
  async getLiveness(): Promise<{ status: string; timestamp: string }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/health/live`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching liveness:', error);
      throw error;
    }
  }

  // Get readiness status
  async getReadiness(): Promise<{ status: string; timestamp: string }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/health/ready`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching readiness:', error);
      throw error;
    }
  }
}

export const systemMonitoringService = SystemMonitoringService.getInstance();
export default systemMonitoringService;
