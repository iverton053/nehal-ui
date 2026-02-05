import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../utils/authStorage';
import {
  Link2,
  Link2Off,
  RefreshCw,
  MoreVertical,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// Platform icons and colors
const platformConfig: Record<string, {
  name: string;
  icon: string;
  color: string;
  bgColor: string;
}> = {
  google_ads: {
    name: 'Google Ads',
    icon: '🔵',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
  },
  facebook_ads: {
    name: 'Facebook Ads',
    icon: '📘',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
  },
  instagram_ads: {
    name: 'Instagram Ads',
    icon: '📷',
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
  },
  linkedin_ads: {
    name: 'LinkedIn Ads',
    icon: '💼',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
  },
  twitter_ads: {
    name: 'Twitter/X Ads',
    icon: '🐦',
    color: 'text-gray-300',
    bgColor: 'bg-gray-500/10',
  },
  pinterest_ads: {
    name: 'Pinterest Ads',
    icon: '📌',
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
  },
  snapchat_ads: {
    name: 'Snapchat Ads',
    icon: '👻',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
  },
};

interface ConnectedAccount {
  id: string;
  platform: string;
  account_id: string;
  account_name: string;
  connection_status: {
    is_connected: boolean;
    last_sync: string;
    last_error?: string;
    sync_frequency: number;
    auto_sync: boolean;
  };
  account_info: {
    currency: string;
    timezone: string;
    status: string;
  };
  performance_summary?: {
    total_spend_30d: number;
    total_campaigns: number;
    active_campaigns: number;
    avg_ctr: number;
    avg_roas: number;
  };
  credentials: {
    expires_at?: string;
  };
}

interface PlatformStatus {
  configured: boolean;
  connected: boolean;
  account_name?: string;
  account_id?: string;
  expires_at?: string;
  needs_refresh: boolean;
}

interface SyncStatus {
  isSyncing: boolean;
  lastSyncTime: string | null;
  isScheduled: boolean;
}

// Simple toast notification
const useSimpleToast = () => {
  const [toast, setToast] = useState<{ title: string; description: string; variant?: string } | null>(null);

  const showToast = (options: { title: string; description: string; variant?: string }) => {
    setToast(options);
    setTimeout(() => setToast(null), 4000);
  };

  const ToastComponent = () => toast ? (
    <div className={`fixed bottom-4 right-4 z-50 p-4 rounded-lg shadow-lg border ${
      toast.variant === 'destructive'
        ? 'bg-red-900/90 border-red-500/50 text-red-100'
        : 'bg-gray-800/90 border-gray-700 text-white'
    }`}>
      <div className="font-medium">{toast.title}</div>
      <div className="text-sm opacity-80">{toast.description}</div>
    </div>
  ) : null;

  return { toast: showToast, ToastComponent };
};

export function ConnectedAdAccounts() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [platformStatus, setPlatformStatus] = useState<Record<string, PlatformStatus>>({});
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const { toast, ToastComponent } = useSimpleToast();

  // Check URL params for OAuth callback status
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get('success');
    const error = params.get('error');

    if (success) {
      toast({
        title: 'Account Connected',
        description: `Successfully connected ${platformConfig[success]?.name || success} account`,
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (error) {
      toast({
        variant: 'destructive',
        title: 'Connection Failed',
        description: error === 'invalid_state'
          ? 'Session expired. Please try again.'
          : `Failed to connect: ${error}`,
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [accountsRes, statusRes, syncRes] = await Promise.all([
        fetch('/api/ad-accounts', { headers }).then(r => r.json()),
        fetch('/api/ad-oauth/status', { headers }).then(r => r.json()),
        fetch('/api/ad-metrics/status', { headers }).then(r => r.json()).catch(() => ({ data: null })),
      ]);

      setAccounts(accountsRes.data || []);
      setPlatformStatus(statusRes.data || {});
      setSyncStatus(syncRes.data);
    } catch (error) {
      console.error('Failed to fetch ad accounts:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load connected accounts',
      });
    } finally {
      setLoading(false);
    }
  };

  const connectPlatform = async (platform: string) => {
    setConnecting(platform);
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/ad-oauth/${platform}/authorize`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      const { authUrl } = data.data;
      window.location.href = authUrl;
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Connection Failed',
        description: 'Failed to start OAuth flow',
      });
      setConnecting(null);
    }
  };

  const disconnectAccount = async (accountId: string) => {
    try {
      const token = getAuthToken();
      await fetch(`/api/ad-accounts/${accountId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({
        title: 'Account Disconnected',
        description: 'Ad account has been disconnected',
      });
      fetchData();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to disconnect account',
      });
    }
    setOpenDropdown(null);
  };

  const syncAccount = async (accountId: string) => {
    setSyncing(accountId);
    setOpenDropdown(null);
    try {
      const token = getAuthToken();
      await fetch(`/api/ad-metrics/sync/${accountId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({
        title: 'Sync Started',
        description: 'Syncing metrics from platform...',
      });
      setTimeout(() => {
        fetchData();
        setSyncing(null);
      }, 3000);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Sync Failed',
        description: 'Failed to sync account metrics',
      });
      setSyncing(null);
    }
  };

  const syncAllAccounts = async () => {
    try {
      const token = getAuthToken();
      await fetch('/api/ad-metrics/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({
        title: 'Sync Started',
        description: 'Syncing all connected accounts...',
      });
      setTimeout(fetchData, 5000);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Sync Failed',
        description: 'Failed to start sync',
      });
    }
  };

  const refreshToken = async (platform: string, accountId: string) => {
    setOpenDropdown(null);
    try {
      const token = getAuthToken();
      await fetch(`/api/ad-oauth/${platform}/refresh`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ accountId })
      });
      toast({
        title: 'Token Refreshed',
        description: 'Access token has been refreshed',
      });
      fetchData();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Refresh Failed',
        description: 'Failed to refresh token. Please reconnect the account.',
      });
    }
  };

  const formatCurrency = (value: number, currency: string = 'INR') => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ToastComponent />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Connected Ad Accounts</h3>
          <p className="text-sm text-gray-400">
            Connect your ad platform accounts to sync real campaign metrics
          </p>
        </div>
        <div className="flex items-center gap-2">
          {syncStatus && (
            <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
              syncStatus.isScheduled ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-500/20 text-gray-400'
            }`}>
              {syncStatus.isSyncing ? (
                <><Loader2 className="h-3 w-3 animate-spin" /> Syncing...</>
              ) : syncStatus.lastSyncTime ? (
                <><Clock className="h-3 w-3" /> Last sync: {formatDistanceToNow(new Date(syncStatus.lastSyncTime), { addSuffix: true })}</>
              ) : (
                'Not synced yet'
              )}
            </span>
          )}
          <button
            onClick={syncAllAccounts}
            disabled={accounts.length === 0 || syncStatus?.isSyncing}
            className="flex items-center gap-2 px-4 py-2 bg-gray-700/50 hover:bg-gray-700 border border-gray-600 rounded-lg text-sm text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${syncStatus?.isSyncing ? 'animate-spin' : ''}`} />
            Sync All
          </button>
        </div>
      </div>

      {/* Connected Accounts */}
      {accounts.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => {
            const config = platformConfig[account.platform] || {
              name: account.platform,
              icon: '🔗',
              color: 'text-gray-400',
              bgColor: 'bg-gray-500/10',
            };
            const needsRefresh = account.credentials.expires_at &&
              new Date(account.credentials.expires_at) < new Date(Date.now() + 24 * 60 * 60 * 1000);

            return (
              <motion.div
                key={account.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`glass-effect rounded-xl p-4 ${needsRefresh ? 'border-yellow-500/50' : ''}`}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{config.icon}</span>
                    <div>
                      <h4 className="font-medium text-white">{account.account_name}</h4>
                      <p className="text-xs text-gray-400">{config.name}</p>
                    </div>
                  </div>
                  <div className="relative">
                    <button
                      onClick={() => setOpenDropdown(openDropdown === account.id ? null : account.id)}
                      className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
                    >
                      <MoreVertical className="h-4 w-4 text-gray-400" />
                    </button>
                    {openDropdown === account.id && (
                      <div className="absolute right-0 mt-1 w-40 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[60]">
                        <button
                          onClick={() => syncAccount(account.id)}
                          disabled={syncing === account.id}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors"
                        >
                          <RefreshCw className="h-4 w-4" /> Sync Now
                        </button>
                        {needsRefresh && (
                          <button
                            onClick={() => refreshToken(account.platform, account.id)}
                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors"
                          >
                            <RefreshCw className="h-4 w-4" /> Refresh Token
                          </button>
                        )}
                        <button
                          onClick={() => disconnectAccount(account.id)}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-gray-700 transition-colors"
                        >
                          <Link2Off className="h-4 w-4" /> Disconnect
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Badges */}
                <div className="flex items-center gap-2 mb-4">
                  {account.connection_status.is_connected ? (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-green-500/20 text-green-400 border border-green-500/30">
                      <CheckCircle className="h-3 w-3" /> Connected
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-red-500/20 text-red-400 border border-red-500/30">
                      <AlertCircle className="h-3 w-3" /> Disconnected
                    </span>
                  )}
                  {needsRefresh && (
                    <span className="px-2 py-1 rounded-full text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                      Token expiring
                    </span>
                  )}
                </div>

                {/* Performance Summary */}
                {account.performance_summary && (
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-700/50">
                    <div>
                      <p className="text-xs text-gray-500">30-Day Spend</p>
                      <p className="font-semibold text-white">
                        {formatCurrency(account.performance_summary.total_spend_30d, account.account_info.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Active Campaigns</p>
                      <p className="font-semibold text-white">
                        {account.performance_summary.active_campaigns} / {account.performance_summary.total_campaigns}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Avg CTR</p>
                      <p className="font-semibold text-white flex items-center">
                        {account.performance_summary.avg_ctr.toFixed(2)}%
                        {account.performance_summary.avg_ctr > 2 ? (
                          <ArrowUpRight className="h-3 w-3 ml-1 text-green-400" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3 ml-1 text-red-400" />
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">ROAS</p>
                      <p className="font-semibold text-white flex items-center">
                        {account.performance_summary.avg_roas.toFixed(2)}x
                        {account.performance_summary.avg_roas > 3 && (
                          <TrendingUp className="h-3 w-3 ml-1 text-green-400" />
                        )}
                      </p>
                    </div>
                  </div>
                )}

                {/* Last Sync */}
                {account.connection_status.last_sync && (
                  <p className="text-xs text-gray-500 mt-3">
                    Last synced: {formatDistanceToNow(new Date(account.connection_status.last_sync), { addSuffix: true })}
                  </p>
                )}

                {/* Error */}
                {account.connection_status.last_error && (
                  <div className="mt-3 p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <p className="text-xs text-red-400">{account.connection_status.last_error}</p>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 bg-gray-800/50 border border-gray-700 rounded-xl">
          <Link2 className="h-5 w-5 text-gray-400" />
          <p className="text-gray-400">
            No ad accounts connected yet. Connect an ad platform below to start syncing real campaign metrics.
          </p>
        </div>
      )}

      {/* Available Platforms to Connect */}
      <div className="glass-effect rounded-xl p-6">
        <h4 className="font-semibold text-white mb-4">Connect New Platform</h4>
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
          {Object.entries(platformConfig).map(([platform, config]) => {
            const status = platformStatus[platform];
            const isConnected = accounts.some(a => a.platform === platform);
            const isConfigured = status?.configured;

            return (
              <button
                key={platform}
                disabled={!isConfigured || connecting === platform}
                onClick={() => connectPlatform(platform)}
                className={`flex items-center gap-3 p-4 rounded-xl border transition-all text-left ${config.bgColor} ${
                  !isConfigured
                    ? 'opacity-50 cursor-not-allowed border-gray-700'
                    : 'border-gray-700 hover:border-gray-600'
                }`}
              >
                <span className="text-2xl">{config.icon}</span>
                <div className="flex-1">
                  <p className={`font-medium ${config.color}`}>{config.name}</p>
                  <p className="text-xs text-gray-400">
                    {connecting === platform ? (
                      <><Loader2 className="h-3 w-3 inline animate-spin mr-1" /> Connecting...</>
                    ) : !isConfigured ? (
                      'Not configured'
                    ) : isConnected ? (
                      <><CheckCircle className="h-3 w-3 inline mr-1 text-green-400" /> Connected</>
                    ) : (
                      <><Link2 className="h-3 w-3 inline mr-1" /> Click to connect</>
                    )}
                  </p>
                </div>
                {isConnected && <CheckCircle className="h-4 w-4 text-green-400" />}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-gray-500 mt-3">
          * Platform credentials must be configured in the backend environment for OAuth to work
        </p>
      </div>

      {/* Platform Metrics Overview */}
      {accounts.length > 0 && <PlatformMetricsOverview />}
    </div>
  );
}

// Platform metrics overview component
function PlatformMetricsOverview() {
  const [summary, setSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthToken();
    fetch('/api/ad-metrics/summary', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(res => setSummary(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="glass-effect rounded-xl p-6">
        <h4 className="font-semibold text-white mb-4">Platform Performance (Last 30 Days)</h4>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
        </div>
      </div>
    );
  }

  if (summary.length === 0) return null;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value: number) => {
    if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M';
    if (value >= 1000) return (value / 1000).toFixed(1) + 'K';
    return value.toFixed(0);
  };

  return (
    <div className="glass-effect rounded-xl p-6">
      <h4 className="font-semibold text-white mb-4">Platform Performance (Last 30 Days)</h4>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-3 font-medium text-gray-400">Platform</th>
              <th className="text-right py-3 font-medium text-gray-400">Spend</th>
              <th className="text-right py-3 font-medium text-gray-400">Impressions</th>
              <th className="text-right py-3 font-medium text-gray-400">Clicks</th>
              <th className="text-right py-3 font-medium text-gray-400">CTR</th>
              <th className="text-right py-3 font-medium text-gray-400">Conversions</th>
              <th className="text-right py-3 font-medium text-gray-400">ROAS</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((platform) => {
              const config = platformConfig[platform._id] || { name: platform._id, icon: '🔗' };
              return (
                <tr key={platform._id} className="border-b border-gray-700/50">
                  <td className="py-3">
                    <div className="flex items-center gap-2 text-white">
                      <span>{config.icon}</span>
                      <span>{config.name}</span>
                    </div>
                  </td>
                  <td className="text-right py-3 font-medium text-white">{formatCurrency(platform.totalSpend)}</td>
                  <td className="text-right py-3 text-gray-300">{formatNumber(platform.totalImpressions)}</td>
                  <td className="text-right py-3 text-gray-300">{formatNumber(platform.totalClicks)}</td>
                  <td className="text-right py-3">
                    <span className={platform.avgCtr > 2 ? 'text-green-400' : 'text-gray-400'}>
                      {platform.avgCtr.toFixed(2)}%
                    </span>
                  </td>
                  <td className="text-right py-3 text-gray-300">{formatNumber(platform.totalConversions || 0)}</td>
                  <td className="text-right py-3">
                    <span className={platform.roas > 3 ? 'text-green-400 font-medium' : 'text-gray-300'}>
                      {platform.roas.toFixed(2)}x
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ConnectedAdAccounts;
