/**
 * useCompliance Hook
 * Provides methods for managing compliance data including checks, data mappings, audit logs, and consent records
 */

import { useState, useCallback } from 'react';
import api from '../services/api';

// Types
export interface ComplianceCheck {
  id: string;
  category: 'GDPR' | 'SOC2' | 'HIPAA' | 'CCPA' | 'PCI-DSS' | 'ISO27001';
  requirement: string;
  description?: string;
  status: 'compliant' | 'non-compliant' | 'partial' | 'in-progress' | 'not-applicable';
  severity: 'critical' | 'high' | 'medium' | 'low';
  evidence?: string[];
  remediation?: string;
  last_checked: string;
  next_check?: string;
}

export interface DataMapping {
  id: string;
  data_type: string;
  collection_purpose: string;
  legal_basis: string;
  retention_period: string;
  processing_activities: string[];
  third_party_sharing: boolean;
  third_party_recipients?: string[];
  security_measures: string[];
  data_subject_categories?: string[];
  cross_border_transfer?: boolean;
  transfer_countries?: string[];
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user_id: string;
  user_name: string;
  action: string;
  resource: string;
  ip_address: string;
  user_agent: string;
  details?: Record<string, any>;
}

export interface ConsentRecord {
  id: string;
  subscriberId: string;
  consentType: 'marketing' | 'data_processing' | 'third_party_sharing' | 'profiling' | 'cookies';
  granted: boolean;
  source: string;
  legalBasis: string;
  consentText: string;
  consentVersion: string;
  grantedAt?: string;
  revokedAt?: string;
  createdAt: string;
}

export interface ScanResult {
  timestamp: string;
  checksPerformed: number;
  checksUpdated: number;
  results: Array<{
    id: string;
    requirement: string;
    status: string;
    newEvidence: string[];
  }>;
}

export interface DataMappingInput {
  dataType: string;
  collectionPurpose: string;
  legalBasis: string;
  retentionPeriod: string;
  processingActivities?: string[];
  thirdPartySharing?: boolean;
  thirdPartyRecipients?: string[];
  securityMeasures?: string[];
  dataSubjectCategories?: string[];
  crossBorderTransfer?: boolean;
  transferCountries?: string[];
  transferSafeguards?: string;
}

interface AuditLogFilters {
  page?: number;
  limit?: number;
  action?: string;
  resourceType?: string;
  startDate?: string;
  endDate?: string;
  source?: string;
}

interface ConsentRecordFilters {
  page?: number;
  limit?: number;
  type?: string;
  granted?: boolean;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export const useCompliance = () => {
  // State
  const [complianceChecks, setComplianceChecks] = useState<ComplianceCheck[]>([]);
  const [dataMappings, setDataMappings] = useState<DataMapping[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [consentRecords, setConsentRecords] = useState<ConsentRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [auditLogsPagination, setAuditLogsPagination] = useState<PaginationInfo | null>(null);
  const [consentPagination, setConsentPagination] = useState<PaginationInfo | null>(null);

  /**
   * Load compliance checks from the API
   */
  const loadComplianceChecks = useCallback(async (filters?: { category?: string; status?: string; severity?: string }) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters?.category) params.append('category', filters.category);
      if (filters?.status) params.append('status', filters.status);
      if (filters?.severity) params.append('severity', filters.severity);

      const response = await api.get(`/compliance/checks${params.toString() ? `?${params.toString()}` : ''}`);

      if (response.data.success) {
        setComplianceChecks(response.data.checks || []);
        return response.data.checks;
      } else {
        throw new Error(response.data.error || 'Failed to load compliance checks');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load compliance checks';
      setError(message);
      console.error('Error loading compliance checks:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Load data mappings from the API
   */
  const loadDataMappings = useCallback(async (activeOnly: boolean = false) => {
    try {
      setLoading(true);
      setError(null);

      const params = activeOnly ? '?isActive=true' : '';
      const response = await api.get(`/compliance/data-mappings${params}`);

      if (response.data.success) {
        setDataMappings(response.data.mappings || []);
        return response.data.mappings;
      } else {
        throw new Error(response.data.error || 'Failed to load data mappings');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load data mappings';
      setError(message);
      console.error('Error loading data mappings:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Load audit logs with filters and pagination
   */
  const loadAuditLogs = useCallback(async (filters?: AuditLogFilters) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters?.page) params.append('page', String(filters.page));
      if (filters?.limit) params.append('limit', String(filters.limit));
      if (filters?.action) params.append('action', filters.action);
      if (filters?.resourceType) params.append('resourceType', filters.resourceType);
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);
      if (filters?.source) params.append('source', filters.source);

      const response = await api.get(`/compliance/audit-logs${params.toString() ? `?${params.toString()}` : ''}`);

      if (response.data.success) {
        setAuditLogs(response.data.logs || []);
        setAuditLogsPagination(response.data.pagination || null);
        return response.data.logs;
      } else {
        throw new Error(response.data.error || 'Failed to load audit logs');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load audit logs';
      setError(message);
      console.error('Error loading audit logs:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Load consent records with filters and pagination
   */
  const loadConsentRecords = useCallback(async (filters?: ConsentRecordFilters) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters?.page) params.append('page', String(filters.page));
      if (filters?.limit) params.append('limit', String(filters.limit));
      if (filters?.type) params.append('type', filters.type);
      if (filters?.granted !== undefined) params.append('granted', String(filters.granted));

      const response = await api.get(`/compliance/consent-records${params.toString() ? `?${params.toString()}` : ''}`);

      if (response.data.success) {
        setConsentRecords(response.data.records || []);
        setConsentPagination(response.data.pagination || null);
        return response.data.records;
      } else {
        throw new Error(response.data.error || 'Failed to load consent records');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load consent records';
      setError(message);
      console.error('Error loading consent records:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Run automated compliance scan
   */
  const runComplianceScan = useCallback(async (): Promise<ScanResult | null> => {
    try {
      setScanning(true);
      setError(null);

      const response = await api.post('/compliance/scan');

      if (response.data.success) {
        // Reload compliance checks after scan
        await loadComplianceChecks();
        return response.data.scan;
      } else {
        throw new Error(response.data.error || 'Failed to run compliance scan');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to run compliance scan';
      setError(message);
      console.error('Error running compliance scan:', err);
      return null;
    } finally {
      setScanning(false);
    }
  }, [loadComplianceChecks]);

  /**
   * Create a new data mapping
   */
  const saveDataMapping = useCallback(async (data: DataMappingInput): Promise<DataMapping | null> => {
    try {
      setError(null);

      const response = await api.post('/compliance/data-mappings', data);

      if (response.data.success) {
        const newMapping = response.data.mapping;
        setDataMappings(prev => [newMapping, ...prev]);
        return newMapping;
      } else {
        throw new Error(response.data.error || 'Failed to create data mapping');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create data mapping';
      setError(message);
      console.error('Error creating data mapping:', err);
      throw err;
    }
  }, []);

  /**
   * Update a data mapping
   */
  const updateDataMapping = useCallback(async (id: string, updates: Partial<DataMappingInput>): Promise<DataMapping | null> => {
    try {
      setError(null);

      const response = await api.put(`/compliance/data-mappings/${id}`, updates);

      if (response.data.success) {
        const updatedMapping = response.data.mapping;
        setDataMappings(prev => prev.map(m => m.id === id ? updatedMapping : m));
        return updatedMapping;
      } else {
        throw new Error(response.data.error || 'Failed to update data mapping');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update data mapping';
      setError(message);
      console.error('Error updating data mapping:', err);
      throw err;
    }
  }, []);

  /**
   * Delete a data mapping
   */
  const deleteDataMapping = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);

      const response = await api.delete(`/compliance/data-mappings/${id}`);

      if (response.data.success) {
        setDataMappings(prev => prev.filter(m => m.id !== id));
        return true;
      } else {
        throw new Error(response.data.error || 'Failed to delete data mapping');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete data mapping';
      setError(message);
      console.error('Error deleting data mapping:', err);
      return false;
    }
  }, []);

  /**
   * Export compliance report in specified format
   */
  const exportComplianceReport = useCallback((format: 'json' | 'csv' | 'pdf' = 'json') => {
    const reportData = {
      generated_at: new Date().toISOString(),
      compliance_checks: complianceChecks,
      data_mappings: dataMappings,
      audit_summary: {
        total_logs: auditLogs.length,
        recent_activities: auditLogs.slice(0, 10)
      },
      consent_summary: {
        total_records: consentRecords.length,
        granted: consentRecords.filter(r => r.granted).length,
        revoked: consentRecords.filter(r => !r.granted).length
      }
    };

    let blob: Blob;
    let filename: string;

    if (format === 'json') {
      blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
      filename = `compliance-report-${new Date().toISOString().split('T')[0]}.json`;
    } else if (format === 'csv') {
      // Create CSV for compliance checks
      const headers = ['Category', 'Requirement', 'Status', 'Severity', 'Last Checked'];
      const rows = complianceChecks.map(c => [
        c.category,
        c.requirement,
        c.status,
        c.severity,
        c.last_checked
      ]);
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      blob = new Blob([csvContent], { type: 'text/csv' });
      filename = `compliance-report-${new Date().toISOString().split('T')[0]}.csv`;
    } else {
      // For PDF, just export as JSON (actual PDF generation would require a library)
      blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
      filename = `compliance-report-${new Date().toISOString().split('T')[0]}.json`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, [complianceChecks, dataMappings, auditLogs, consentRecords]);

  /**
   * Get compliance statistics
   */
  const getComplianceStats = useCallback(() => {
    const total = complianceChecks.length;
    const compliant = complianceChecks.filter(c => c.status === 'compliant').length;
    const nonCompliant = complianceChecks.filter(c => c.status === 'non-compliant').length;
    const partial = complianceChecks.filter(c => c.status === 'partial').length;
    const inProgress = complianceChecks.filter(c => c.status === 'in-progress').length;

    const byCategory = complianceChecks.reduce((acc, check) => {
      acc[check.category] = acc[check.category] || { total: 0, compliant: 0 };
      acc[check.category].total++;
      if (check.status === 'compliant') acc[check.category].compliant++;
      return acc;
    }, {} as Record<string, { total: number; compliant: number }>);

    const bySeverity = complianceChecks.reduce((acc, check) => {
      acc[check.severity] = acc[check.severity] || { total: 0, compliant: 0 };
      acc[check.severity].total++;
      if (check.status === 'compliant') acc[check.severity].compliant++;
      return acc;
    }, {} as Record<string, { total: number; compliant: number }>);

    return {
      total,
      compliant,
      nonCompliant,
      partial,
      inProgress,
      percentage: total > 0 ? Math.round((compliant / total) * 100) : 0,
      byCategory,
      bySeverity
    };
  }, [complianceChecks]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // State
    complianceChecks,
    dataMappings,
    auditLogs,
    consentRecords,
    loading,
    scanning,
    error,
    auditLogsPagination,
    consentPagination,

    // Actions
    loadComplianceChecks,
    loadDataMappings,
    loadAuditLogs,
    loadConsentRecords,
    runComplianceScan,
    saveDataMapping,
    updateDataMapping,
    deleteDataMapping,
    exportComplianceReport,
    getComplianceStats,
    clearError
  };
};

export default useCompliance;
