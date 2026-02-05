import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  Link,
  Globe,
  Loader2,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Shield,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  ArrowUpRight,
  Calendar,
  Filter,
  RefreshCw,
  Users,
  Pencil
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';

interface Backlink {
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  anchorText: string;
  domainAuthority: number;
  pageAuthority: number;
  isDoFollow: boolean;
  firstSeen: string;
  lastChecked: string;
  status: 'active' | 'lost' | 'new';
}

interface BacklinkResult {
  website_url: string;
  timestamp: string;
  backlinks: Backlink[];
  summary: {
    totalBacklinks: number;
    referringDomains: number;
    doFollowLinks: number;
    noFollowLinks: number;
    avgDomainAuthority: number;
    newBacklinks: number;
    lostBacklinks: number;
  };
  domainDistribution: { domain: string; count: number }[];
  authorityDistribution: { range: string; count: number; color: string }[];
}

const BacklinkAnalysisTool: React.FC = () => {
  // Client data for auto-loading
  const { clientId, clientName, website, hasClientData, hasWebsite } = useClientData();
  const { isCustomMode, hasAutoLoaded, setCustomMode, markAsLoaded } = useAutoAnalysis(clientId);

  const [websiteUrl, setWebsiteUrl] = useState('');
  const [timeDuration, setTimeDuration] = useState('30d');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<BacklinkResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'lost' | 'new'>('all');
  const [filterDoFollow, setFilterDoFollow] = useState<'all' | 'dofollow' | 'nofollow'>('all');

  // Use backend API for proper RBAC, feature gates, and quota enforcement
  const API_BASE_URL = '/api';

  // Auto-load analysis with client data
  useEffect(() => {
    if (hasWebsite && !hasAutoLoaded && !isCustomMode) {
      setWebsiteUrl(website);
      analyzeBacklinksWithData(website, timeDuration);
      markAsLoaded();
    }
  }, [hasWebsite, hasAutoLoaded, isCustomMode, website]);

  // Reset when switching clients
  useEffect(() => {
    if (clientId) {
      setResult(null);
      setError(null);
      if (website) setWebsiteUrl(website);
    }
  }, [clientId]);

  const timeOptions = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: '1y', label: 'Last year' },
  ];

  // Helper function for auto-load with specific data
  const analyzeBacklinksWithData = async (url: string, duration: string) => {
    if (!url) return;

    setIsLoading(true);
    setError(null);

    try {
      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/backlinks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          domain: url.replace(/https?:\/\//, '').split('/')[0],
          date_range: duration,
        }),
      });

      // Safe JSON parsing - handle non-JSON responses (e.g., 502 Bad Gateway HTML)
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('Backlink Analysis service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `Backlink Analysis requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your backlink analysis limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use Backlink Analysis.');
        }
        throw new Error(data.message || 'Failed to analyze backlinks');
      }

      const resultData = data.data || data;
      if (resultData && (resultData.total_backlinks !== undefined || resultData.backlinks || resultData.overview)) {
        setResult(resultData);
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Backlink analysis failed:', err);
      setError(err.message || 'Failed to analyze backlinks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const analyzeBacklinks = async () => {
    if (!websiteUrl) {
      setError('Please enter a website URL');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/backlinks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          domain: websiteUrl.replace(/https?:\/\//, '').split('/')[0],
          date_range: timeDuration,
        }),
      });

      // Safe JSON parsing - handle non-JSON responses (e.g., 502 Bad Gateway HTML)
      const text2 = await response.text();
      let data;
      try {
        data = JSON.parse(text2);
      } catch (parseError) {
        console.error('Invalid JSON response:', text2.substring(0, 200));
        throw new Error('Backlink Analysis service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `Backlink Analysis requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your backlink analysis limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use Backlink Analysis.');
        }
        throw new Error(data.message || 'Failed to analyze backlinks');
      }

      const resultData = data.data || data;
      if (resultData && (resultData.total_backlinks !== undefined || resultData.backlinks || resultData.overview)) {
        setResult(resultData);
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Backlink analysis failed:', err);
      setError(err.message || 'Failed to analyze backlinks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getDAColor = (da: number) => {
    if (da >= 80) return 'text-green-400';
    if (da >= 60) return 'text-blue-400';
    if (da >= 40) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-400 bg-green-600/20';
      case 'new': return 'text-blue-400 bg-blue-600/20';
      case 'lost': return 'text-red-400 bg-red-600/20';
      default: return 'text-gray-400 bg-gray-600/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="w-3 h-3" />;
      case 'new': return <TrendingUp className="w-3 h-3" />;
      case 'lost': return <TrendingDown className="w-3 h-3" />;
      default: return null;
    }
  };

  const filteredBacklinks = result?.backlinks.filter(bl => {
    if (filterStatus !== 'all' && bl.status !== filterStatus) return false;
    if (filterDoFollow === 'dofollow' && !bl.isDoFollow) return false;
    if (filterDoFollow === 'nofollow' && bl.isDoFollow) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Client Data Indicator */}
      {hasClientData && !isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-cyan-600/20 border border-cyan-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-cyan-400" />
            <span className="text-cyan-300">
              Analyzing <span className="font-semibold text-white">{clientName}</span>'s backlinks
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => analyzeBacklinksWithData(website, timeDuration)}
              disabled={isLoading || !hasWebsite}
              className="p-2 bg-cyan-600/30 hover:bg-cyan-600/40 rounded-lg text-cyan-400 transition-colors disabled:opacity-50"
              title="Refresh Analysis"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setCustomMode(true)}
              className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700/70 rounded-lg text-gray-300 text-sm flex items-center gap-1.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Custom Analysis
            </button>
          </div>
        </motion.div>
      )}

      {/* Custom Mode Banner */}
      {isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-teal-600/20 border border-teal-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Pencil className="w-5 h-5 text-teal-400" />
            <span className="text-teal-300">Custom Analysis Mode</span>
          </div>
          {hasClientData && (
            <button
              onClick={() => setCustomMode(false)}
              className="px-3 py-1.5 bg-teal-600/30 hover:bg-teal-600/40 rounded-lg text-teal-300 text-sm flex items-center gap-1.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              Use Client Data
            </button>
          )}
        </motion.div>
      )}

      {/* Input Form */}
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-cyan-600/20 rounded-lg">
            <Link className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Backlink Analysis</h3>
            <p className="text-sm text-gray-400">Analyze backlink profile and quality</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="md:col-span-2 relative">
            <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition-colors"
            />
          </div>

          <select
            value={timeDuration}
            onChange={(e) => setTimeDuration(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-cyan-500/50 focus:outline-none transition-colors"
          >
            {timeOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <button
          onClick={analyzeBacklinks}
          disabled={isLoading}
          className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Link className="w-5 h-5" />
              <span>Analyze Backlinks</span>
            </>
          )}
        </button>

        {error && (
          <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-cyan-600/20 to-cyan-800/10 border border-cyan-500/30">
                <p className="text-xs text-gray-400 mb-1">Total Backlinks</p>
                <p className="text-xl font-bold text-cyan-400">{result.summary.totalBacklinks.toLocaleString()}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-purple-600/20 to-purple-800/10 border border-purple-500/30">
                <p className="text-xs text-gray-400 mb-1">Ref. Domains</p>
                <p className="text-xl font-bold text-purple-400">{result.summary.referringDomains}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-green-600/20 to-green-800/10 border border-green-500/30">
                <p className="text-xs text-gray-400 mb-1">DoFollow</p>
                <p className="text-xl font-bold text-green-400">{result.summary.doFollowLinks}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-yellow-600/20 to-yellow-800/10 border border-yellow-500/30">
                <p className="text-xs text-gray-400 mb-1">NoFollow</p>
                <p className="text-xl font-bold text-yellow-400">{result.summary.noFollowLinks}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-blue-600/20 to-blue-800/10 border border-blue-500/30">
                <p className="text-xs text-gray-400 mb-1">Avg DA</p>
                <p className="text-xl font-bold text-blue-400">{result.summary.avgDomainAuthority}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-emerald-600/20 to-emerald-800/10 border border-emerald-500/30">
                <p className="text-xs text-gray-400 mb-1">New Links</p>
                <p className="text-xl font-bold text-emerald-400">+{result.summary.newBacklinks}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-red-600/20 to-red-800/10 border border-red-500/30">
                <p className="text-xs text-gray-400 mb-1">Lost Links</p>
                <p className="text-xl font-bold text-red-400">-{result.summary.lostBacklinks}</p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Authority Distribution */}
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyan-400" />
                  Authority Distribution
                </h4>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={result.authorityDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={70}
                        dataKey="count"
                        nameKey="range"
                        label={({ range, count }) => `${range}: ${count}`}
                      >
                        {result.authorityDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2 mt-4 justify-center">
                  {result.authorityDistribution.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-gray-400">DA {item.range}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Referring Domains */}
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-400" />
                  Top Referring Domains
                </h4>
                <div className="space-y-3">
                  {result.domainDistribution.map((domain, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-gray-400 text-sm w-32 truncate">{domain.domain}</span>
                      <div className="flex-1 h-2 bg-gray-700/50 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
                          style={{ width: `${(domain.count / result.domainDistribution[0].count) * 100}%` }}
                        />
                      </div>
                      <span className="text-cyan-400 font-medium text-sm w-10 text-right">{domain.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Backlinks List */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Link className="w-5 h-5 text-cyan-400" />
                  Backlinks ({filteredBacklinks?.length || 0})
                </h4>
                <div className="flex gap-2">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as any)}
                    className="px-3 py-1.5 bg-gray-800/50 border border-gray-700 rounded-lg text-sm text-gray-300"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="new">New</option>
                    <option value="lost">Lost</option>
                  </select>
                  <select
                    value={filterDoFollow}
                    onChange={(e) => setFilterDoFollow(e.target.value as any)}
                    className="px-3 py-1.5 bg-gray-800/50 border border-gray-700 rounded-lg text-sm text-gray-300"
                  >
                    <option value="all">All Types</option>
                    <option value="dofollow">DoFollow</option>
                    <option value="nofollow">NoFollow</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {filteredBacklinks?.map((backlink, index) => (
                  <div
                    key={index}
                    className="p-4 bg-gray-800/30 border border-gray-700/50 rounded-xl hover:border-cyan-500/30 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <a
                            href={backlink.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:text-cyan-300 font-medium truncate flex items-center gap-1"
                          >
                            {backlink.sourceDomain}
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                          <span className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 ${getStatusColor(backlink.status)}`}>
                            {getStatusIcon(backlink.status)}
                            {backlink.status}
                          </span>
                        </div>
                        <p className="text-gray-500 text-sm truncate">{backlink.sourceUrl}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs">
                          <span className="text-gray-400">
                            Anchor: <span className="text-white">{backlink.anchorText}</span>
                          </span>
                          <span className={`px-2 py-0.5 rounded ${backlink.isDoFollow ? 'bg-green-600/20 text-green-400' : 'bg-yellow-600/20 text-yellow-400'}`}>
                            {backlink.isDoFollow ? 'DoFollow' : 'NoFollow'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2">
                          <div className="text-center">
                            <p className="text-xs text-gray-500">DA</p>
                            <p className={`font-bold ${getDAColor(backlink.domainAuthority)}`}>{backlink.domainAuthority}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-gray-500">PA</p>
                            <p className={`font-bold ${getDAColor(backlink.pageAuthority)}`}>{backlink.pageAuthority}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BacklinkAnalysisTool;
