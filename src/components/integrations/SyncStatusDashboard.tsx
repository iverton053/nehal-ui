/**
 * Unified Sync Status Dashboard
 *
 * Comprehensive dashboard showing sync status across all sections:
 * - Email Marketing
 * - Landing Pages
 * - Social Leads
 * - Financial/Invoicing
 * - Communication Hub
 * - Client Portal
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Clock,
  Loader2,
  Mail,
  Globe,
  Users,
  DollarSign,
  MessageCircle,
  Layout,
  TrendingUp,
  ArrowRight,
  Database,
  Zap,
  AlertTriangle,
  XCircle,
  Activity,
  Filter,
  ChevronDown,
  ChevronUp,
  ExternalLink
} from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../../config/api';

interface SyncStats {
  total: number;
  synced: number;
  pending: number;
  failed: number;
  lastSync: string | null;
  lastError?: string;
}

interface SectionSync {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  stats: SyncStats;
  enabled: boolean;
  lastActivity?: string;
}

interface SyncHistoryItem {
  id: string;
  section: string;
  operation: 'create' | 'update' | 'delete' | 'sync';
  status: 'success' | 'failed' | 'pending';
  contactEmail?: string;
  description: string;
  timestamp: string;
  errorMessage?: string;
}

const SyncStatusDashboard: React.FC = () => {
  const [sections, setSections] = useState<SectionSync[]>([]);
  const [history, setHistory] = useState<SyncHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'success' | 'failed'>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch sync status for all sections
  const fetchSyncStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/crm/sync/status`, {
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const data = await response.json();

        // Map API response to section data
        const sectionData: SectionSync[] = [
          {
            id: 'email',
            name: 'Email Marketing',
            icon: Mail,
            color: 'text-blue-400',
            bgColor: 'bg-blue-500/20',
            stats: data.email || { total: 0, synced: 0, pending: 0, failed: 0, lastSync: null },
            enabled: true
          },
          {
            id: 'landing_pages',
            name: 'Landing Pages',
            icon: Layout,
            color: 'text-purple-400',
            bgColor: 'bg-purple-500/20',
            stats: data.landingPages || { total: 0, synced: 0, pending: 0, failed: 0, lastSync: null },
            enabled: true
          },
          {
            id: 'social_leads',
            name: 'Social Leads',
            icon: Users,
            color: 'text-pink-400',
            bgColor: 'bg-pink-500/20',
            stats: data.socialLeads || { total: 0, synced: 0, pending: 0, failed: 0, lastSync: null },
            enabled: true
          },
          {
            id: 'financial',
            name: 'Financial',
            icon: DollarSign,
            color: 'text-emerald-400',
            bgColor: 'bg-emerald-500/20',
            stats: data.financial || { total: 0, synced: 0, pending: 0, failed: 0, lastSync: null },
            enabled: true
          },
          {
            id: 'communication',
            name: 'Communication',
            icon: MessageCircle,
            color: 'text-cyan-400',
            bgColor: 'bg-cyan-500/20',
            stats: data.communication || { total: 0, synced: 0, pending: 0, failed: 0, lastSync: null },
            enabled: true
          },
          {
            id: 'portal',
            name: 'Client Portal',
            icon: Globe,
            color: 'text-orange-400',
            bgColor: 'bg-orange-500/20',
            stats: data.portal || { total: 0, synced: 0, pending: 0, failed: 0, lastSync: null },
            enabled: true
          }
        ];

        setSections(sectionData);
      }
    } catch (error) {
      console.error('Failed to fetch sync status:', error);
    }
  }, []);

  // Fetch sync history
  const fetchSyncHistory = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/crm/sync/history?limit=50`, {
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        setHistory(data.history || []);
      }
    } catch (error) {
      console.error('Failed to fetch sync history:', error);
    }
  }, []);

  // Initial load
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchSyncStatus(), fetchSyncHistory()]);
      setLoading(false);
    };
    loadData();
  }, [fetchSyncStatus, fetchSyncHistory]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchSyncStatus();
      fetchSyncHistory();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh, fetchSyncStatus, fetchSyncHistory]);

  // Trigger manual sync for all sections
  const triggerFullSync = async () => {
    setSyncing(true);
    try {
      await fetch(`${API_BASE_URL}/crm/sync`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sections: 'all' })
      });

      // Refresh status after sync
      setTimeout(() => {
        fetchSyncStatus();
        fetchSyncHistory();
        setSyncing(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to trigger sync:', error);
      setSyncing(false);
    }
  };

  // Trigger sync for specific section
  const triggerSectionSync = async (sectionId: string) => {
    setSyncing(true);
    try {
      await fetch(`${API_BASE_URL}/crm/sync`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sections: [sectionId] })
      });

      setTimeout(() => {
        fetchSyncStatus();
        fetchSyncHistory();
        setSyncing(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to trigger section sync:', error);
      setSyncing(false);
    }
  };

  // Calculate overall stats
  const overallStats = sections.reduce(
    (acc, section) => ({
      total: acc.total + section.stats.total,
      synced: acc.synced + section.stats.synced,
      pending: acc.pending + section.stats.pending,
      failed: acc.failed + section.stats.failed
    }),
    { total: 0, synced: 0, pending: 0, failed: 0 }
  );

  const syncPercentage = overallStats.total > 0
    ? Math.round((overallStats.synced / overallStats.total) * 100)
    : 0;

  // Filter history
  const filteredHistory = history.filter(item => {
    if (historyFilter === 'all') return true;
    return item.status === historyFilter;
  });

  const formatTimeAgo = (timestamp: string | null) => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-400" />;
      default:
        return <Activity className="w-4 h-4 text-gray-400" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">CRM Sync Status</h2>
          <p className="text-gray-400 mt-1">
            Monitor and manage data synchronization across all sections
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-gray-600 bg-gray-700 text-purple-500 focus:ring-purple-500"
            />
            Auto-refresh
          </label>
          <button
            onClick={triggerFullSync}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {syncing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Sync All
          </button>
        </div>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Database className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{overallStats.total.toLocaleString()}</p>
              <p className="text-sm text-gray-400">Total Records</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 rounded-lg">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{overallStats.synced.toLocaleString()}</p>
              <p className="text-sm text-gray-400">Synced ({syncPercentage}%)</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-500/20 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{overallStats.pending.toLocaleString()}</p>
              <p className="text-sm text-gray-400">Pending</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-500/20 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{overallStats.failed.toLocaleString()}</p>
              <p className="text-sm text-gray-400">Failed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Section Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sections.map((section) => {
          const Icon = section.icon;
          const isExpanded = expandedSection === section.id;
          const syncRate = section.stats.total > 0
            ? Math.round((section.stats.synced / section.stats.total) * 100)
            : 0;

          return (
            <motion.div
              key={section.id}
              layout
              className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden"
            >
              <div
                className="p-4 cursor-pointer"
                onClick={() => setExpandedSection(isExpanded ? null : section.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 ${section.bgColor} rounded-lg`}>
                      <Icon className={`w-5 h-5 ${section.color}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{section.name}</h3>
                      <p className="text-sm text-gray-400">
                        {section.stats.synced}/{section.stats.total} synced
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {section.stats.failed > 0 && (
                      <span className="flex items-center gap-1 text-xs text-red-400 bg-red-500/20 px-2 py-1 rounded-full">
                        <AlertTriangle className="w-3 h-3" />
                        {section.stats.failed}
                      </span>
                    )}
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3">
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${syncRate}%` }}
                      className={`h-full rounded-full ${
                        syncRate === 100 ? 'bg-emerald-500' :
                        syncRate > 50 ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                    />
                  </div>
                  <div className="flex justify-between mt-1 text-xs text-gray-500">
                    <span>Last sync: {formatTimeAgo(section.stats.lastSync)}</span>
                    <span>{syncRate}%</span>
                  </div>
                </div>
              </div>

              {/* Expanded Details */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-gray-700"
                  >
                    <div className="p-4 space-y-3">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-emerald-500/10 rounded-lg p-2">
                          <p className="text-lg font-semibold text-emerald-400">
                            {section.stats.synced}
                          </p>
                          <p className="text-xs text-gray-400">Synced</p>
                        </div>
                        <div className="bg-yellow-500/10 rounded-lg p-2">
                          <p className="text-lg font-semibold text-yellow-400">
                            {section.stats.pending}
                          </p>
                          <p className="text-xs text-gray-400">Pending</p>
                        </div>
                        <div className="bg-red-500/10 rounded-lg p-2">
                          <p className="text-lg font-semibold text-red-400">
                            {section.stats.failed}
                          </p>
                          <p className="text-xs text-gray-400">Failed</p>
                        </div>
                      </div>

                      {section.stats.lastError && (
                        <div className="flex items-start gap-2 p-2 bg-red-500/10 rounded-lg text-sm">
                          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                          <p className="text-red-300">{section.stats.lastError}</p>
                        </div>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerSectionSync(section.id);
                        }}
                        disabled={syncing}
                        className={`w-full flex items-center justify-center gap-2 px-3 py-2 ${section.bgColor} ${section.color} rounded-lg text-sm font-medium transition-colors hover:opacity-80 disabled:opacity-50`}
                      >
                        {syncing ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RefreshCw className="w-4 h-4" />
                        )}
                        Sync {section.name}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Sync History */}
      <div className="bg-gray-800/50 rounded-xl border border-gray-700">
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-purple-400" />
            <h3 className="font-semibold text-white">Recent Sync Activity</h3>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value as 'all' | 'success' | 'failed')}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-1 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-gray-700 max-h-80 overflow-y-auto">
          {filteredHistory.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No sync activity found</p>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div key={item.id} className="p-3 hover:bg-gray-700/30 transition-colors">
                <div className="flex items-start gap-3">
                  {getStatusIcon(item.status)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white capitalize">
                        {item.operation}
                      </span>
                      <span className="text-xs text-gray-500">•</span>
                      <span className="text-xs text-gray-400">{item.section}</span>
                    </div>
                    <p className="text-sm text-gray-400 truncate">{item.description}</p>
                    {item.errorMessage && (
                      <p className="text-xs text-red-400 mt-1">{item.errorMessage}</p>
                    )}
                  </div>
                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {formatTimeAgo(item.timestamp)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SyncStatusDashboard;
