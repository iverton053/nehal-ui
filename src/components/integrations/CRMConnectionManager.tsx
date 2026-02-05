/**
 * CRM Connection Manager
 *
 * Unified component for managing external CRM connections (HubSpot, Zoho, Salesforce)
 * Handles OAuth connection flow, sync settings, and connection status display
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Link2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Settings,
  Trash2,
  Clock,
  ArrowRightLeft,
  Database,
  ChevronRight,
  ExternalLink,
  Play,
  History,
  Loader2,
  Shield,
  Zap
} from 'lucide-react';
import {
  crmIntegrationService,
  CRMConnection,
  CRMProvider,
  CRM_PROVIDERS,
  SyncSettings,
  ConnectionStatus
} from '../../services/crmIntegrationService';

// ============ TYPES ============

interface CRMConnectionManagerProps {
  onConnectionChange?: (connections: CRMConnection[]) => void;
}

// ============ HELPER FUNCTIONS ============

const getStatusInfo = (status: ConnectionStatus) => {
  switch (status) {
    case 'active':
      return {
        icon: <CheckCircle2 className="w-4 h-4" />,
        text: 'Connected',
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30'
      };
    case 'error':
      return {
        icon: <AlertCircle className="w-4 h-4" />,
        text: 'Error',
        color: 'text-red-400',
        bg: 'bg-red-500/10',
        border: 'border-red-500/30'
      };
    case 'expired':
      return {
        icon: <Clock className="w-4 h-4" />,
        text: 'Token Expired',
        color: 'text-yellow-400',
        bg: 'bg-yellow-500/10',
        border: 'border-yellow-500/30'
      };
    default:
      return {
        icon: <XCircle className="w-4 h-4" />,
        text: 'Not Connected',
        color: 'text-gray-400',
        bg: 'bg-gray-500/10',
        border: 'border-gray-500/30'
      };
  }
};

const formatDate = (dateString?: string) => {
  if (!dateString) return 'Never';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatSyncDirection = (direction: string) => {
  switch (direction) {
    case 'bidirectional':
      return 'Two-way Sync';
    case 'crm_to_iverton':
      return 'CRM to Iverton';
    case 'iverton_to_crm':
      return 'Iverton to CRM';
    default:
      return direction;
  }
};

// ============ MAIN COMPONENT ============

const CRMConnectionManager: React.FC<CRMConnectionManagerProps> = ({
  onConnectionChange
}) => {
  const [connections, setConnections] = useState<CRMConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<CRMProvider | null>(null);
  const [disconnecting, setDisconnecting] = useState<CRMProvider | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedProvider, setExpandedProvider] = useState<CRMProvider | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState<CRMProvider | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState<CRMProvider | null>(null);
  const [syncHistory, setSyncHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Fetch connections on mount
  const fetchConnections = useCallback(async () => {
    try {
      setLoading(true);
      const data = await crmIntegrationService.getConnections();
      setConnections(data);
      onConnectionChange?.(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onConnectionChange]);

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  // Get connection for a specific provider
  const getConnection = (provider: CRMProvider): CRMConnection | undefined => {
    return connections.find(c => c.provider === provider);
  };

  // Handle OAuth connection
  const handleConnect = async (provider: CRMProvider) => {
    try {
      setConnecting(provider);
      setError(null);

      const connection = await crmIntegrationService.connectWithPopup(provider);

      // Update connections list
      setConnections(prev => {
        const filtered = prev.filter(c => c.provider !== provider);
        return [...filtered, connection];
      });

      onConnectionChange?.(connections);
    } catch (err: any) {
      if (err.message !== 'popup_closed') {
        setError(err.message);
      }
    } finally {
      setConnecting(null);
    }
  };

  // Handle disconnect
  const handleDisconnect = async (provider: CRMProvider) => {
    if (!confirm(`Are you sure you want to disconnect ${CRM_PROVIDERS[provider].name}? This will stop all syncing.`)) {
      return;
    }

    try {
      setDisconnecting(provider);
      setError(null);

      await crmIntegrationService.disconnect(provider);

      setConnections(prev => prev.filter(c => c.provider !== provider));
      onConnectionChange?.(connections.filter(c => c.provider !== provider));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDisconnecting(null);
    }
  };

  // Handle manual sync
  const handleSync = async (provider?: CRMProvider) => {
    try {
      setSyncing(true);
      setError(null);

      await crmIntegrationService.triggerSync({ provider, syncType: 'incremental' });

      // Refresh connections to get updated sync stats
      await fetchConnections();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  };

  // Handle viewing sync history
  const handleViewHistory = async (provider: CRMProvider) => {
    try {
      setLoadingHistory(true);
      setShowHistoryModal(provider);
      const response = await crmIntegrationService.getSyncHistory(provider, { limit: 50 });
      setSyncHistory(response.history || []);
    } catch (err: any) {
      console.error('Error fetching sync history:', err);
      setSyncHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Count connected CRMs
  const connectedCount = connections.filter(c => c.status === 'active').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border border-gray-700/50">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
        <div className="absolute top-0 right-0 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl" />

        <div className="relative p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl">
                  <Database className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">CRM Connections</h2>
              </div>
              <p className="text-gray-400 max-w-xl">
                Connect your existing CRM (HubSpot, Zoho, or Salesforce) to sync contacts
                and leverage their data for AI-powered marketing automation.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl px-4 py-2 border border-gray-700/50">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-white font-semibold">{connectedCount}</span>
                  <span className="text-gray-400 text-sm">connected</span>
                </div>
              </div>

              <button
                onClick={() => handleSync()}
                disabled={syncing || connectedCount === 0}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors"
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
        </div>
      </div>

      {/* Error Display */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span className="text-red-400">{error}</span>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-400 hover:text-red-300"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
        </div>
      ) : (
        /* CRM Provider Cards */
        <div className="space-y-4">
          {(Object.keys(CRM_PROVIDERS) as CRMProvider[]).map((provider) => {
            const meta = CRM_PROVIDERS[provider];
            const connection = getConnection(provider);
            const isConnected = connection?.status === 'active';
            const isExpanded = expandedProvider === provider;
            const statusInfo = connection ? getStatusInfo(connection.status) : getStatusInfo('inactive');

            return (
              <motion.div
                key={provider}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 overflow-hidden"
              >
                {/* Provider Header */}
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                        style={{ backgroundColor: `${meta.color}20` }}
                      >
                        {meta.icon}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                          {meta.name}
                          {isConnected && (
                            <span className="text-xs px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full">
                              Active
                            </span>
                          )}
                        </h3>
                        <p className="text-sm text-gray-400">{meta.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Status Badge */}
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${statusInfo.bg} ${statusInfo.border} border`}>
                        <span className={statusInfo.color}>{statusInfo.icon}</span>
                        <span className={`text-sm font-medium ${statusInfo.color}`}>
                          {statusInfo.text}
                        </span>
                      </div>

                      {/* Connect/Disconnect Button */}
                      {isConnected ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setExpandedProvider(isExpanded ? null : provider)}
                            className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-white"
                          >
                            <motion.div
                              animate={{ rotate: isExpanded ? 90 : 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ChevronRight className="w-5 h-5" />
                            </motion.div>
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleConnect(provider)}
                          disabled={connecting === provider}
                          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 text-white rounded-xl font-medium transition-all shadow-lg shadow-blue-500/25"
                        >
                          {connecting === provider ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Link2 className="w-4 h-4" />
                          )}
                          Connect
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Connection Details (when connected but not expanded) */}
                  {isConnected && !isExpanded && connection && (
                    <div className="mt-4 flex items-center gap-6 text-sm">
                      {connection.accountName && (
                        <div className="flex items-center gap-2 text-gray-400">
                          <Shield className="w-4 h-4" />
                          <span>{connection.accountName}</span>
                        </div>
                      )}
                      {connection.syncStats && (
                        <div className="flex items-center gap-2 text-gray-400">
                          <Database className="w-4 h-4" />
                          <span>{connection.syncStats.syncedContacts} contacts synced</span>
                        </div>
                      )}
                      {connection.syncStats?.lastSyncAt && (
                        <div className="flex items-center gap-2 text-gray-400">
                          <Clock className="w-4 h-4" />
                          <span>Last sync: {formatDate(connection.syncStats.lastSyncAt)}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Expanded Details */}
                <AnimatePresence>
                  {isConnected && isExpanded && connection && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden border-t border-gray-700/50"
                    >
                      <div className="p-5 space-y-5">
                        {/* Account Info */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-gray-800/50 rounded-xl p-4">
                            <div className="text-sm text-gray-400 mb-1">Account</div>
                            <div className="text-white font-medium">
                              {connection.accountName || 'Unknown'}
                            </div>
                            {connection.accountEmail && (
                              <div className="text-sm text-gray-500">{connection.accountEmail}</div>
                            )}
                          </div>

                          <div className="bg-gray-800/50 rounded-xl p-4">
                            <div className="text-sm text-gray-400 mb-1">Sync Direction</div>
                            <div className="text-white font-medium flex items-center gap-2">
                              <ArrowRightLeft className="w-4 h-4 text-blue-400" />
                              {formatSyncDirection(connection.syncSettings?.direction || 'crm_to_iverton')}
                            </div>
                          </div>

                          <div className="bg-gray-800/50 rounded-xl p-4">
                            <div className="text-sm text-gray-400 mb-1">Connected Since</div>
                            <div className="text-white font-medium">
                              {formatDate(connection.connectedAt)}
                            </div>
                          </div>
                        </div>

                        {/* Sync Stats */}
                        {connection.syncStats && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/10 rounded-xl p-4 border border-blue-500/20">
                              <div className="text-2xl font-bold text-blue-400">
                                {connection.syncStats.totalContacts}
                              </div>
                              <div className="text-sm text-gray-400">Total Contacts</div>
                            </div>
                            <div className="bg-gradient-to-br from-emerald-900/30 to-emerald-800/10 rounded-xl p-4 border border-emerald-500/20">
                              <div className="text-2xl font-bold text-emerald-400">
                                {connection.syncStats.syncedContacts}
                              </div>
                              <div className="text-sm text-gray-400">Synced</div>
                            </div>
                            <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/10 rounded-xl p-4 border border-purple-500/20">
                              <div className="text-2xl font-bold text-purple-400">
                                {connection.syncStats.lastSyncResult === 'success' ? 'OK' : connection.syncStats.lastSyncResult || '-'}
                              </div>
                              <div className="text-sm text-gray-400">Last Result</div>
                            </div>
                            <div className="bg-gradient-to-br from-orange-900/30 to-orange-800/10 rounded-xl p-4 border border-orange-500/20">
                              <div className="text-2xl font-bold text-orange-400">
                                {connection.syncStats.syncErrors}
                              </div>
                              <div className="text-sm text-gray-400">Errors</div>
                            </div>
                          </div>
                        )}

                        {/* Error Display */}
                        {connection.lastError && (
                          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                            <div className="flex items-start gap-3">
                              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                              <div>
                                <div className="text-red-400 font-medium">Last Error</div>
                                <div className="text-sm text-red-300/80 mt-1">
                                  {connection.lastError}
                                </div>
                                {connection.lastErrorAt && (
                                  <div className="text-xs text-red-400/60 mt-2">
                                    {formatDate(connection.lastErrorAt)}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleSync(provider)}
                              disabled={syncing}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl font-medium transition-colors"
                            >
                              {syncing ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Play className="w-4 h-4" />
                              )}
                              Sync Now
                            </button>

                            <button
                              onClick={() => setShowSettingsModal(provider)}
                              className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl font-medium transition-colors"
                            >
                              <Settings className="w-4 h-4" />
                              Settings
                            </button>

                            <button
                              onClick={() => handleViewHistory(provider)}
                              className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl font-medium transition-colors"
                            >
                              <History className="w-4 h-4" />
                              History
                            </button>
                          </div>

                          <button
                            onClick={() => handleDisconnect(provider)}
                            disabled={disconnecting === provider}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl font-medium transition-colors border border-red-500/30"
                          >
                            {disconnecting === provider ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                            Disconnect
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Features List (when not connected) */}
                {!isConnected && (
                  <div className="px-5 pb-5">
                    <div className="flex flex-wrap gap-2">
                      {meta.features.map((feature, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-gray-800/50 text-gray-400 text-sm rounded-lg border border-gray-700/50"
                        >
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Info Card */}
      <div className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-xl p-5 border border-blue-500/20">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-blue-500/20 rounded-lg shrink-0">
            <Zap className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h4 className="font-semibold text-white mb-1">Why Connect Your CRM?</h4>
            <p className="text-sm text-gray-400">
              Iverton supercharges your existing CRM by using your contact data for AI-powered
              content generation, automated marketing campaigns, and predictive analytics.
              Your CRM remains your single source of truth while Iverton handles the marketing automation.
            </p>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <CRMSettingsModal
            provider={showSettingsModal}
            connection={getConnection(showSettingsModal)!}
            onClose={() => setShowSettingsModal(null)}
            onSave={async (settings) => {
              try {
                await crmIntegrationService.updateSyncSettings(showSettingsModal, settings);
                await fetchConnections();
                setShowSettingsModal(null);
              } catch (err: any) {
                setError(err.message);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistoryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setShowHistoryModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 rounded-2xl border border-gray-700 max-w-2xl w-full max-h-[80vh] overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-5 border-b border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{CRM_PROVIDERS[showHistoryModal].icon}</span>
                    <div>
                      <h3 className="text-lg font-bold text-white">{CRM_PROVIDERS[showHistoryModal].name} Sync History</h3>
                      <p className="text-sm text-gray-400">Recent synchronization activity</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowHistoryModal(null)}
                    className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-400 hover:text-white"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto max-h-[60vh]">
                {loadingHistory ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                    <span className="ml-3 text-gray-400">Loading sync history...</span>
                  </div>
                ) : syncHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <History className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">No sync history available yet</p>
                    <p className="text-sm text-gray-500 mt-1">Sync activity will appear here after your first sync</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {syncHistory.map((entry, index) => (
                      <div
                        key={entry.id || index}
                        className={`p-4 rounded-xl border ${
                          entry.success
                            ? 'bg-green-500/5 border-green-500/20'
                            : 'bg-red-500/5 border-red-500/20'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${entry.success ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                              {entry.success ? (
                                <CheckCircle2 className="w-4 h-4 text-green-400" />
                              ) : (
                                <XCircle className="w-4 h-4 text-red-400" />
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-white">
                                {entry.operation || 'Sync'} - {entry.entityType || 'contact'}
                              </p>
                              <p className="text-sm text-gray-400">
                                {entry.direction === 'inbound' ? 'CRM → Iverton' : 'Iverton → CRM'}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs text-gray-500">
                            {entry.createdAt ? new Date(entry.createdAt).toLocaleString() : 'Unknown time'}
                          </span>
                        </div>
                        {entry.error && (
                          <p className="mt-2 text-sm text-red-400 bg-red-500/10 p-2 rounded-lg">
                            {entry.error}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-gray-700 bg-gray-800/50">
                <button
                  onClick={() => setShowHistoryModal(null)}
                  className="w-full py-2 px-4 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ============ SETTINGS MODAL ============

interface CRMSettingsModalProps {
  provider: CRMProvider;
  connection: CRMConnection;
  onClose: () => void;
  onSave: (settings: Partial<SyncSettings>) => Promise<void>;
}

const CRMSettingsModal: React.FC<CRMSettingsModalProps> = ({
  provider,
  connection,
  onClose,
  onSave
}) => {
  const meta = CRM_PROVIDERS[provider];
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Partial<SyncSettings>>({
    direction: connection.syncSettings?.direction || 'crm_to_iverton',
    autoSync: connection.syncSettings?.autoSync ?? true,
    syncIntervalMinutes: connection.syncSettings?.syncIntervalMinutes || 60,
    syncOnWebhook: connection.syncSettings?.syncOnWebhook ?? true,
    conflictResolution: connection.syncSettings?.conflictResolution || 'crm_wins'
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(settings);
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-gray-900 rounded-2xl border border-gray-700 max-w-lg w-full overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-5 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{meta.icon}</span>
              <div>
                <h3 className="text-lg font-bold text-white">{meta.name} Settings</h3>
                <p className="text-sm text-gray-400">Configure sync behavior</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-400 hover:text-white"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Sync Direction */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Sync Direction
            </label>
            <select
              value={settings.direction}
              onChange={(e) => setSettings({ ...settings, direction: e.target.value as any })}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="crm_to_iverton">CRM to Iverton (Read-only)</option>
              <option value="bidirectional">Two-way Sync</option>
              <option value="iverton_to_crm">Iverton to CRM</option>
            </select>
            <p className="mt-1.5 text-xs text-gray-500">
              Controls how data flows between systems
            </p>
          </div>

          {/* Auto Sync */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-gray-300">Auto Sync</div>
              <p className="text-xs text-gray-500">Automatically sync on a schedule</p>
            </div>
            <button
              onClick={() => setSettings({ ...settings, autoSync: !settings.autoSync })}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                settings.autoSync ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  settings.autoSync ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>

          {/* Sync Interval */}
          {settings.autoSync && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Sync Interval (minutes)
              </label>
              <input
                type="number"
                min={15}
                max={1440}
                value={settings.syncIntervalMinutes}
                onChange={(e) => setSettings({ ...settings, syncIntervalMinutes: parseInt(e.target.value) || 60 })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}

          {/* Webhook Sync */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-gray-300">Real-time Webhooks</div>
              <p className="text-xs text-gray-500">Sync immediately when CRM data changes</p>
            </div>
            <button
              onClick={() => setSettings({ ...settings, syncOnWebhook: !settings.syncOnWebhook })}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                settings.syncOnWebhook ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  settings.syncOnWebhook ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>

          {/* Conflict Resolution */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Conflict Resolution
            </label>
            <select
              value={settings.conflictResolution}
              onChange={(e) => setSettings({ ...settings, conflictResolution: e.target.value as any })}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="crm_wins">CRM Wins (Recommended)</option>
              <option value="iverton_wins">Iverton Wins</option>
              <option value="last_write_wins">Last Write Wins</option>
              <option value="manual">Manual Review</option>
            </select>
            <p className="mt-1.5 text-xs text-gray-500">
              How to handle conflicting data changes
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-800/50 p-5 border-t border-gray-700 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-xl font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl font-medium transition-colors"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Settings
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CRMConnectionManager;
