import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface DocumentTemplate {
  id: string;
  name: string;
  type: 'report' | 'contract' | 'invoice' | 'proposal' | 'letter' | 'certificate';
  category: string;
  format: 'pdf' | 'docx' | 'html' | 'csv' | 'xlsx';
  template: string;
  variables: string[];
  styling: {
    theme: string;
    fonts: Record<string, string>;
    colors: Record<string, string>;
    layout: Record<string, any>;
  };
  metadata: {
    version: string;
    author: string;
    description: string;
    tags: string[];
    created: Date;
    lastModified: Date;
  };
  isActive: boolean;
}

export interface GeneratedDocument {
  id: string;
  requestId: string;
  templateId: string;
  userId: string;
  filename: string;
  format: string;
  size: number;
  status: 'generating' | 'completed' | 'failed' | 'expired';
  downloadUrl?: string;
  expiresAt: Date;
  generatedAt?: Date;
  error?: string;
  metadata: Record<string, any>;
  analytics: {
    generationTime: number;
    templateSize: number;
    dataPoints: number;
    complexity: 'low' | 'medium' | 'high';
  };
}

export interface DocumentRequest {
  templateId: string;
  data: Record<string, any>;
  format?: 'pdf' | 'docx' | 'html' | 'csv' | 'xlsx';
  options?: {
    filename?: string;
    watermark?: string;
    password?: string;
    permissions?: string[];
    compression?: boolean;
    attachments?: string[];
  };
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  scheduledFor?: Date;
  metadata?: Record<string, any>;
}

export interface DocumentMetrics {
  totalGenerated: number;
  successRate: number;
  avgGenerationTime: number;
  popularTemplates: Array<{
    templateId: string;
    name: string;
    usage: number;
  }>;
  formatBreakdown: Record<string, number>;
  recentDocuments: GeneratedDocument[];
  errorAnalysis: Record<string, number>;
}

interface UseDocumentsOptions {
  enableRealTime?: boolean;
  autoRefreshMetrics?: boolean;
  refreshInterval?: number;
}

interface UseDocumentsReturn {
  documents: GeneratedDocument[];
  templates: DocumentTemplate[];
  metrics: DocumentMetrics | null;
  isLoading: boolean;
  error: string | null;
  isConnected: boolean;
  generateDocument: (request: DocumentRequest) => Promise<string>;
  queueDocument: (request: DocumentRequest) => Promise<string>;
  downloadDocument: (documentId: string) => Promise<void>;
  getDocument: (documentId: string) => Promise<GeneratedDocument | null>;
  refreshMetrics: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  previewTemplate: (templateId: string, data?: Record<string, any>) => Promise<string>;
  addTemplate: (template: Omit<DocumentTemplate, 'id' | 'metadata'>) => Promise<void>;
  updateTemplate: (templateId: string, updates: Partial<DocumentTemplate>) => Promise<void>;
  deleteTemplate: (templateId: string) => Promise<void>;
}

export const useDocuments = (
  options: UseDocumentsOptions = {}
): UseDocumentsReturn => {
  const {
    enableRealTime = true,
    autoRefreshMetrics = true,
    refreshInterval = 30000 // 30 seconds
  } = options;

  const [documents, setDocuments] = useState<GeneratedDocument[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [metrics, setMetrics] = useState<DocumentMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchMetrics = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/documents/metrics', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        setMetrics(result.data);
        setError(null);
      } else {
        throw new Error(result.message || 'Failed to fetch document metrics');
      }
    } catch (err) {
      console.error('Failed to fetch document metrics:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch metrics');
    }
  }, []);

  const fetchTemplates = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/documents/templates', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        setTemplates(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch document templates');
      }
    } catch (err) {
      console.error('Failed to fetch document templates:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch templates');
    }
  }, []);

  const fetchDocumentHistory = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/documents/user/history?limit=50', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        setDocuments(result.data.documents);
      } else {
        throw new Error(result.message || 'Failed to fetch document history');
      }
    } catch (err) {
      console.error('Failed to fetch document history:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch history');
    }
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        fetchMetrics(),
        fetchTemplates(),
        fetchDocumentHistory()
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchMetrics, fetchTemplates, fetchDocumentHistory]);

  const generateDocument = useCallback(async (request: DocumentRequest): Promise<string> => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/documents/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Refresh history after generation
        setTimeout(fetchDocumentHistory, 1000);
        setTimeout(fetchMetrics, 1000);

        return result.data.documentId || result.data.requestId;
      } else {
        throw new Error(result.message || 'Failed to generate document');
      }
    } catch (err) {
      console.error('Failed to generate document:', err);
      throw err;
    }
  }, [fetchDocumentHistory, fetchMetrics]);

  const queueDocument = useCallback(async (request: DocumentRequest): Promise<string> => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/documents/queue', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Refresh history after queuing
        setTimeout(fetchDocumentHistory, 1000);

        return result.data.requestId;
      } else {
        throw new Error(result.message || 'Failed to queue document');
      }
    } catch (err) {
      console.error('Failed to queue document:', err);
      throw err;
    }
  }, [fetchDocumentHistory]);

  const getDocument = useCallback(async (documentId: string): Promise<GeneratedDocument | null> => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/documents/${documentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error(result.message || 'Failed to get document');
      }
    } catch (err) {
      console.error('Failed to get document:', err);
      throw err;
    }
  }, []);

  const downloadDocument = useCallback(async (documentId: string): Promise<void> => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/documents/${documentId}/download`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Get filename from Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/);
      const filename = filenameMatch ? filenameMatch[1] : `document_${documentId}`;

      // Create blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

    } catch (err) {
      console.error('Failed to download document:', err);
      throw err;
    }
  }, []);

  const previewTemplate = useCallback(async (templateId: string, data: Record<string, any> = {}): Promise<string> => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/documents/templates/${templateId}/preview`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ data })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        return result.data.content;
      } else {
        throw new Error(result.message || 'Failed to preview template');
      }
    } catch (err) {
      console.error('Failed to preview template:', err);
      throw err;
    }
  }, []);

  const addTemplate = useCallback(async (templateData: Omit<DocumentTemplate, 'id' | 'metadata'>): Promise<void> => {
    try {
      const token = getAuthToken();
      const template = {
        ...templateData,
        id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        metadata: {
          version: '1.0',
          author: 'User',
          description: '',
          tags: [],
          created: new Date().toISOString(),
          lastModified: new Date().toISOString()
        }
      };

      const response = await fetch('/api/documents/templates', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(template)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchTemplates();
      } else {
        throw new Error(result.message || 'Failed to add template');
      }
    } catch (err) {
      console.error('Failed to add document template:', err);
      throw err;
    }
  }, [fetchTemplates]);

  const updateTemplate = useCallback(async (templateId: string, updates: Partial<DocumentTemplate>): Promise<void> => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/documents/templates/${templateId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchTemplates();
      } else {
        throw new Error(result.message || 'Failed to update template');
      }
    } catch (err) {
      console.error('Failed to update document template:', err);
      throw err;
    }
  }, [fetchTemplates]);

  const deleteTemplate = useCallback(async (templateId: string): Promise<void> => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/documents/templates/${templateId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchTemplates();
      } else {
        throw new Error(result.message || 'Failed to delete template');
      }
    } catch (err) {
      console.error('Failed to delete document template:', err);
      throw err;
    }
  }, [fetchTemplates]);

  const setupRealTimeConnection = useCallback(() => {
    if (!enableRealTime) return;

    const token = getAuthToken();
    if (!token) {
      console.warn('No auth token available for real-time documents');
      return;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    socketRef.current = io('', {
      auth: { token },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      autoConnect: false
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Document real-time connection established');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Document real-time connection lost');
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Document connection error:', err);
      setIsConnected(false);
    });

    socket.on('documents:generation:started', (data) => {
      console.log('Document generation started:', data);
      // Refresh history after generation starts
      setTimeout(fetchDocumentHistory, 500);
    });

    socket.on('documents:generation:completed', (data) => {
      console.log('Document generation completed:', data);
      // Refresh history and metrics after completion
      setTimeout(fetchDocumentHistory, 500);
      setTimeout(fetchMetrics, 1000);
    });

    socket.connect();
  }, [enableRealTime, fetchDocumentHistory, fetchMetrics]);

  const setupAutoRefresh = useCallback(() => {
    if (!autoRefreshMetrics || refreshInterval <= 0) return;

    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(() => {
      fetchMetrics().then(() => {
        setupAutoRefresh(); // Schedule next refresh
      });
    }, refreshInterval);
  }, [autoRefreshMetrics, refreshInterval, fetchMetrics]);

  const refreshMetrics = useCallback(async () => {
    await fetchMetrics();
  }, [fetchMetrics]);

  const refreshHistory = useCallback(async () => {
    await fetchDocumentHistory();
  }, [fetchDocumentHistory]);

  // Initialize data and connections
  useEffect(() => {
    refreshData();
    setupRealTimeConnection();
    setupAutoRefresh();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
        refreshTimeoutRef.current = null;
      }
    };
  }, [refreshData, setupRealTimeConnection, setupAutoRefresh]);

  // Update auto-refresh when interval changes
  useEffect(() => {
    setupAutoRefresh();
  }, [setupAutoRefresh]);

  return {
    documents,
    templates,
    metrics,
    isLoading,
    error,
    isConnected,
    generateDocument,
    queueDocument,
    downloadDocument,
    getDocument,
    refreshMetrics,
    refreshHistory,
    previewTemplate,
    addTemplate,
    updateTemplate,
    deleteTemplate
  };
};