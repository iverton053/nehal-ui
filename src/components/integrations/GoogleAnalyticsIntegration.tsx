import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3, Check, X, ExternalLink, RefreshCw, Trash2,
  AlertCircle, ChevronDown, Globe, Users, TrendingUp,
  Clock, Loader2, Link2, Unlink
} from 'lucide-react';
import { googleAnalyticsDataService, GAProperty, GAOverview } from '../../services/googleAnalyticsDataService';

interface GoogleAnalyticsIntegrationProps {
  clientId: string;
  clientName?: string;
  onConnectionChange?: (connected: boolean) => void;
  compact?: boolean;
}

interface ConnectionState {
  configured: boolean;
  connected: boolean;
  propertyId?: string;
  propertyName?: string;
  loading: boolean;
  error?: string;
}

const GoogleAnalyticsIntegration: React.FC<GoogleAnalyticsIntegrationProps> = ({
  clientId,
  clientName,
  onConnectionChange,
  compact = false
}) => {
  const [connectionState, setConnectionState] = useState<ConnectionState>({
    configured: false,
    connected: false,
    loading: true
  });
  const [properties, setProperties] = useState<GAProperty[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<string>('');
  const [showPropertySelector, setShowPropertySelector] = useState(false);
  const [overview, setOverview] = useState<GAOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  // Check connection status on mount
  useEffect(() => {
    checkConnectionStatus();
  }, [clientId]);

  // Listen for OAuth callback
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'ga-oauth-success') {
        checkConnectionStatus();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Check URL params for OAuth callback result
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('ga_connected') === 'true') {
      // Remove the param from URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
      checkConnectionStatus();
    }
  }, []);

  const checkConnectionStatus = async () => {
    setConnectionState(prev => ({ ...prev, loading: true, error: undefined }));

    try {
      const status = await googleAnalyticsDataService.getConnectionStatus(clientId);

      setConnectionState({
        configured: status.configured,
        connected: status.connected,
        loading: false,
        error: status.message && !status.connected ? status.message : undefined
      });

      if (status.connected) {
        // Load properties to get current selection
        await loadProperties();
        // Try to load overview data
        loadOverviewData();
      }

      onConnectionChange?.(status.connected);
    } catch (error: any) {
      setConnectionState({
        configured: false,
        connected: false,
        loading: false,
        error: error.message || 'Failed to check connection status'
      });
    }
  };

  const loadProperties = async () => {
    try {
      const props = await googleAnalyticsDataService.listProperties(clientId);
      setProperties(props);

      // If only one property, auto-select it
      if (props.length === 1 && !selectedProperty) {
        await selectProperty(props[0].id, props[0].name);
      } else if (props.length > 1) {
        setShowPropertySelector(true);
      }
    } catch (error: any) {
      console.error('Error loading properties:', error);
    }
  };

  const loadOverviewData = async () => {
    setLoadingOverview(true);
    try {
      const data = await googleAnalyticsDataService.getOverview(clientId);
      setOverview(data);
    } catch (error: any) {
      // Don't show error - might just need property selection
      console.log('Could not load overview:', error.message);
    } finally {
      setLoadingOverview(false);
    }
  };

  const initiateConnection = async () => {
    setConnecting(true);
    try {
      const authUrl = await googleAnalyticsDataService.initiateAuth(clientId);

      // Open OAuth popup
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      const popup = window.open(
        authUrl,
        'Google Analytics Authorization',
        `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no`
      );

      // Poll for popup close
      const pollTimer = setInterval(() => {
        if (popup?.closed) {
          clearInterval(pollTimer);
          setConnecting(false);
          // Check if connection was successful
          setTimeout(() => checkConnectionStatus(), 1000);
        }
      }, 500);

    } catch (error: any) {
      setConnecting(false);
      setConnectionState(prev => ({
        ...prev,
        error: error.message || 'Failed to initiate connection'
      }));
    }
  };

  const selectProperty = async (propertyId: string, propertyName: string) => {
    try {
      await googleAnalyticsDataService.setProperty(clientId, propertyId, propertyName);
      setSelectedProperty(propertyId);
      setConnectionState(prev => ({
        ...prev,
        propertyId,
        propertyName
      }));
      setShowPropertySelector(false);

      // Load overview with new property
      loadOverviewData();
    } catch (error: any) {
      console.error('Error selecting property:', error);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect Google Analytics?')) return;

    setDisconnecting(true);
    try {
      await googleAnalyticsDataService.disconnect(clientId);
      setConnectionState({
        configured: true,
        connected: false,
        loading: false
      });
      setOverview(null);
      setProperties([]);
      setSelectedProperty('');
      onConnectionChange?.(false);
    } catch (error: any) {
      console.error('Error disconnecting:', error);
    } finally {
      setDisconnecting(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}m ${secs}s`;
  };

  // Compact view for integration lists
  if (compact) {
    return (
      <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg border border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <BarChart3 className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h4 className="font-medium text-white">Google Analytics</h4>
            <p className="text-xs text-gray-400">
              {connectionState.connected
                ? connectionState.propertyName || 'Connected'
                : 'Not connected'}
            </p>
          </div>
        </div>

        {connectionState.loading ? (
          <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
        ) : connectionState.connected ? (
          <div className="flex items-center space-x-2">
            <Check className="w-5 h-5 text-green-400" />
            <button
              onClick={handleDisconnect}
              className="text-gray-400 hover:text-red-400 transition-colors"
              title="Disconnect"
            >
              <Unlink className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={initiateConnection}
            disabled={connecting || !connectionState.configured}
            className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white text-sm rounded-lg transition-colors flex items-center space-x-1"
          >
            {connecting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Link2 className="w-4 h-4" />
                <span>Connect</span>
              </>
            )}
          </button>
        )}
      </div>
    );
  }

  // Full view
  return (
    <div className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <BarChart3 className="w-6 h-6 text-orange-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Google Analytics</h3>
            <p className="text-sm text-gray-400">Website traffic and conversion tracking</p>
          </div>
        </div>

        {connectionState.connected && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => checkConnectionStatus()}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="p-2 text-gray-400 hover:text-red-400 transition-colors"
              title="Disconnect"
            >
              {disconnecting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {connectionState.loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 text-orange-400 animate-spin" />
          </div>
        ) : !connectionState.configured ? (
          <div className="text-center py-6">
            <AlertCircle className="w-12 h-12 text-yellow-400 mx-auto mb-3" />
            <h4 className="font-medium text-white mb-2">Not Configured</h4>
            <p className="text-sm text-gray-400 mb-4">
              Google Analytics API credentials are not configured on the server.
              Contact your administrator to set up the integration.
            </p>
          </div>
        ) : !connectionState.connected ? (
          <div className="text-center py-6">
            <Globe className="w-12 h-12 text-gray-500 mx-auto mb-3" />
            <h4 className="font-medium text-white mb-2">Connect Google Analytics</h4>
            <p className="text-sm text-gray-400 mb-4">
              Connect your Google Analytics account to view website traffic,
              user behavior, and conversion data.
            </p>
            <button
              onClick={initiateConnection}
              disabled={connecting}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-600/50 text-white rounded-lg transition-colors flex items-center space-x-2 mx-auto"
            >
              {connecting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <ExternalLink className="w-5 h-5" />
                  <span>Connect with Google</span>
                </>
              )}
            </button>
            {connectionState.error && (
              <p className="text-sm text-red-400 mt-3">{connectionState.error}</p>
            )}
          </div>
        ) : (
          <>
            {/* Property Selector */}
            <AnimatePresence>
              {showPropertySelector && properties.length > 1 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-4"
                >
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Select GA4 Property
                  </label>
                  <div className="space-y-2">
                    {properties.map(prop => (
                      <button
                        key={prop.id}
                        onClick={() => selectProperty(prop.id, prop.name)}
                        className={`w-full p-3 rounded-lg border text-left transition-colors ${
                          selectedProperty === prop.id
                            ? 'border-orange-500 bg-orange-500/10'
                            : 'border-gray-600 hover:border-gray-500 bg-gray-700/50'
                        }`}
                      >
                        <div className="font-medium text-white">{prop.name}</div>
                        <div className="text-xs text-gray-400">Property ID: {prop.id}</div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Connected Status */}
            <div className="flex items-center space-x-2 mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
              <Check className="w-5 h-5 text-green-400" />
              <span className="text-green-400 font-medium">Connected</span>
              {connectionState.propertyName && (
                <span className="text-gray-400">
                  - {connectionState.propertyName}
                </span>
              )}
              {properties.length > 1 && (
                <button
                  onClick={() => setShowPropertySelector(!showPropertySelector)}
                  className="ml-auto text-sm text-orange-400 hover:text-orange-300"
                >
                  Change Property
                </button>
              )}
            </div>

            {/* Overview Stats */}
            {loadingOverview ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="p-3 bg-gray-700/50 rounded-lg animate-pulse">
                    <div className="h-4 w-16 bg-gray-600 rounded mb-2"></div>
                    <div className="h-6 w-20 bg-gray-600 rounded"></div>
                  </div>
                ))}
              </div>
            ) : overview ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 bg-gray-700/50 rounded-lg">
                  <div className="flex items-center space-x-2 text-gray-400 mb-1">
                    <Users className="w-4 h-4" />
                    <span className="text-xs">Users</span>
                  </div>
                  <div className="text-xl font-semibold text-white">
                    {formatNumber(overview.totalUsers)}
                  </div>
                </div>

                <div className="p-3 bg-gray-700/50 rounded-lg">
                  <div className="flex items-center space-x-2 text-gray-400 mb-1">
                    <Globe className="w-4 h-4" />
                    <span className="text-xs">Sessions</span>
                  </div>
                  <div className="text-xl font-semibold text-white">
                    {formatNumber(overview.sessions)}
                  </div>
                </div>

                <div className="p-3 bg-gray-700/50 rounded-lg">
                  <div className="flex items-center space-x-2 text-gray-400 mb-1">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-xs">Pageviews</span>
                  </div>
                  <div className="text-xl font-semibold text-white">
                    {formatNumber(overview.pageviews)}
                  </div>
                </div>

                <div className="p-3 bg-gray-700/50 rounded-lg">
                  <div className="flex items-center space-x-2 text-gray-400 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs">Avg. Duration</span>
                  </div>
                  <div className="text-xl font-semibold text-white">
                    {formatDuration(overview.avgSessionDuration)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-gray-400">
                <p className="text-sm">
                  {properties.length === 0
                    ? 'No GA4 properties found. Make sure you have GA4 set up.'
                    : 'Select a property to view analytics data.'}
                </p>
              </div>
            )}

            {/* Additional Stats Row */}
            {overview && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                <div className="p-3 bg-gray-700/30 rounded-lg">
                  <div className="text-xs text-gray-400 mb-1">Bounce Rate</div>
                  <div className="text-lg font-medium text-white">
                    {overview.bounceRate.toFixed(1)}%
                  </div>
                </div>

                <div className="p-3 bg-gray-700/30 rounded-lg">
                  <div className="text-xs text-gray-400 mb-1">Engagement</div>
                  <div className="text-lg font-medium text-white">
                    {overview.engagementRate.toFixed(1)}%
                  </div>
                </div>

                <div className="p-3 bg-gray-700/30 rounded-lg">
                  <div className="text-xs text-gray-400 mb-1">New Users</div>
                  <div className="text-lg font-medium text-white">
                    {formatNumber(overview.newUsers)}
                  </div>
                </div>

                <div className="p-3 bg-gray-700/30 rounded-lg">
                  <div className="text-xs text-gray-400 mb-1">Sessions/User</div>
                  <div className="text-lg font-medium text-white">
                    {overview.sessionsPerUser.toFixed(2)}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default GoogleAnalyticsIntegration;
