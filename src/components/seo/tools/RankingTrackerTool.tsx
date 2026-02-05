import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  TrendingUp,
  Globe,
  Loader2,
  Plus,
  Trash2,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Minus,
  Search,
  Calendar,
  BarChart3,
  Users,
  Pencil,
  MapPin,
  Award,
  AlertCircle,
  Lightbulb,
  ExternalLink,
  Target,
  Trophy
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';
import { usePersistedState } from '../../../hooks/useSectionState';

// Country options for rank tracking
const COUNTRY_OPTIONS = [
  { code: 'in', name: 'India' },
  { code: 'us', name: 'United States' },
  { code: 'gb', name: 'United Kingdom' },
  { code: 'au', name: 'Australia' },
  { code: 'ca', name: 'Canada' },
  { code: 'de', name: 'Germany' },
];

interface Competitor {
  position: number;
  domain: string;
  title: string;
  snippet: string;
  url: string;
}

interface OverallCompetitor {
  domain: string;
  rankingsAboveYou: number;
  averagePosition: number;
  keywordsTheyRankFor: string[];
}

interface RankingData {
  keyword: string;
  currentRank: number;
  previousRank: number;
  change: number;
  page: number | null;
  url: string;
  title: string;
  snippet: string;
  searchVolume: number;
  featuredSnippet: boolean;
  localPack: boolean;
  top5Competitors: Competitor[];
  suggestedKeywords: string[];
  history: { date: string; rank: number }[];
}

interface SerpFeatures {
  featuredSnippets: number;
  peopleAlsoAsk: number;
  localPackAppearances: number;
  videoPack: number;
  shoppingResults: number;
}

interface PositionDistribution {
  top3: number;
  top10: number;
  top20: number;
  top50: number;
  top100: number;
  notRanking: number;
  positions_1_3: number;
  positions_4_10: number;
  positions_11_20: number;
  positions_21_50: number;
  positions_51_100: number;
  not_found: number;
}

interface RankingResult {
  website_url: string;
  timestamp: string;
  rankings: RankingData[];
  summary: {
    totalKeywords: number;
    keywordsRanking: number;
    keywordsNotRanking: number;
    improved: number;
    declined: number;
    stable: number;
    avgPosition: number;
    top10Rankings: number;
    top3Rankings: number;
    page1Rankings: number;
  };
  serpFeatures: SerpFeatures;
  overallCompetitors: OverallCompetitor[];
  positionDistribution: PositionDistribution;
  actionableInsights: string | null;
  hasRankings: boolean;
}

// Interface for persisted ranking tracker state
interface RankingTrackerPersistedState {
  websiteUrl: string;
  keywords: string[];
  glCode: string;
  result: RankingResult | null;
  lastAnalyzedClientId: string | null;
  selectedKeyword: string | null;
}

const RankingTrackerTool: React.FC = () => {
  // Client data for auto-loading
  const { clientId, clientName, website, targetKeywords, hasClientData, hasWebsite, hasKeywords } = useClientData();
  const { isCustomMode, hasAutoLoaded, setCustomMode, markAsLoaded } = useAutoAnalysis(clientId);

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<RankingTrackerPersistedState>(
    'ranking-tracker-tool',
    {
      websiteUrl: '',
      keywords: [''],
      glCode: 'in',
      result: null,
      lastAnalyzedClientId: null,
      selectedKeyword: null,
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { websiteUrl, keywords, glCode, result, lastAnalyzedClientId, selectedKeyword } = persistedState;

  // Helper functions to update persisted state
  const setWebsiteUrl = useCallback((val: string) => setPersistedState({ websiteUrl: val }), [setPersistedState]);
  const setKeywords = useCallback((val: string[]) => setPersistedState({ keywords: val }), [setPersistedState]);
  const setGlCode = useCallback((val: string) => setPersistedState({ glCode: val }), [setPersistedState]);
  const setResult = useCallback((val: RankingResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setSelectedKeyword = useCallback((val: string | null) => setPersistedState({ selectedKeyword: val }), [setPersistedState]);

  // Local transient state (doesn't need persistence)
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const API_URL = '';

  // Auto-load analysis with client data
  useEffect(() => {
    if (hasWebsite && hasKeywords && !hasAutoLoaded && !isCustomMode) {
      setWebsiteUrl(website);
      setKeywords(targetKeywords.length > 0 ? targetKeywords : ['']);
      trackRankingsWithData(website, targetKeywords, glCode);
      markAsLoaded();
    }
  }, [hasWebsite, hasKeywords, hasAutoLoaded, isCustomMode, website, targetKeywords]);

  // Handle client switching - only reset if switching to a different client
  useEffect(() => {
    if (clientId) {
      // Only reset if switching to a different client AND not in custom mode
      if (lastAnalyzedClientId && lastAnalyzedClientId !== clientId && !isCustomMode) {
        setResult(null);
        setError(null);
        setSelectedKeyword(null);
      }
      // Always update form fields with current client data
      if (website) setWebsiteUrl(website);
      if (targetKeywords.length > 0) setKeywords(targetKeywords);
    }
  }, [clientId]);

  const addKeyword = () => {
    setKeywords([...keywords, '']);
  };

  const removeKeyword = (index: number) => {
    if (keywords.length > 1) {
      setKeywords(keywords.filter((_, i) => i !== index));
    }
  };

  const updateKeyword = (index: number, value: string) => {
    const newKeywords = [...keywords];
    newKeywords[index] = value;
    setKeywords(newKeywords);
  };

  // Helper function for auto-load with specific data
  const trackRankingsWithData = async (url: string, kws: string[], countryCode: string = 'in') => {
    if (!url || kws.length === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_URL}/api/seo-workflows/rank-check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          domain: url.replace(/https?:\/\//, '').split('/')[0],
          keywords: kws,
          gl_code: countryCode,
        }),
      });

      // Check for empty response before parsing JSON
      const text = await response.text();
      if (!text || text.trim() === '') {
        throw new Error('Ranking tracker service returned an empty response. Please check n8n workflow configuration.');
      }

      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Failed to parse ranking response:', text.substring(0, 200));
        throw new Error('Invalid response from ranking tracker. Please check n8n workflow configuration.');
      }

      if (!response.ok) throw new Error('Failed to track rankings');
      if (data.success && data.data) {
        setResult(data.data);
        if (data.data.rankings?.length > 0) setSelectedKeyword(data.data.rankings[0].keyword);
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Ranking tracker failed:', err);
      setError(err.message || 'Failed to track rankings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const trackRankings = async () => {
    if (!websiteUrl) {
      setError('Please enter a website URL');
      return;
    }

    const validKeywords = keywords.filter(k => k.trim());
    if (validKeywords.length === 0) {
      setError('Please enter at least one keyword');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_URL}/api/seo-workflows/rank-check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          domain: websiteUrl.replace(/https?:\/\//, '').split('/')[0],
          keywords: validKeywords,
          gl_code: glCode,
        }),
      });

      // Check for empty response before parsing JSON
      const text = await response.text();
      if (!text || text.trim() === '') {
        throw new Error('Ranking tracker service returned an empty response. Please check n8n workflow configuration.');
      }

      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Failed to parse ranking response:', text.substring(0, 200));
        throw new Error('Invalid response from ranking tracker. Please check n8n workflow configuration.');
      }

      if (!response.ok) {
        throw new Error('Failed to track rankings');
      }
      if (data.success && data.data) {
        setResult(data.data);
        if (data.data.rankings?.length > 0) {
          setSelectedKeyword(data.data.rankings[0].keyword);
        }
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Ranking tracker failed:', err);
      setError(err.message || 'Failed to track rankings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getRankColor = (rank: number) => {
    if (rank <= 3) return 'text-green-400';
    if (rank <= 10) return 'text-blue-400';
    if (rank <= 20) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const getChangeIcon = (change: number) => {
    if (change > 0) return <ArrowUp className="w-4 h-4 text-green-400" />;
    if (change < 0) return <ArrowDown className="w-4 h-4 text-red-400" />;
    return <Minus className="w-4 h-4 text-gray-400" />;
  };

  const selectedRanking = result?.rankings.find(r => r.keyword === selectedKeyword);

  return (
    <div className="space-y-6">
      {/* Client Data Indicator */}
      {hasClientData && !isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-purple-600/20 border border-purple-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-purple-400" />
            <span className="text-purple-300">
              Tracking <span className="font-semibold text-white">{clientName}</span>'s keywords
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => trackRankingsWithData(website, targetKeywords, glCode)}
              disabled={isLoading || !hasWebsite || !hasKeywords}
              className="p-2 bg-purple-600/30 hover:bg-purple-600/40 rounded-lg text-purple-400 transition-colors disabled:opacity-50"
              title="Refresh Rankings"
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
          className="flex items-center justify-between p-3 bg-indigo-600/20 border border-indigo-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Pencil className="w-5 h-5 text-indigo-400" />
            <span className="text-indigo-300">Custom Analysis Mode</span>
          </div>
          {hasClientData && (
            <button
              onClick={() => setCustomMode(false)}
              className="px-3 py-1.5 bg-indigo-600/30 hover:bg-indigo-600/40 rounded-lg text-indigo-300 text-sm flex items-center gap-1.5 transition-colors"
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
          <div className="p-2 bg-purple-600/20 rounded-lg">
            <TrendingUp className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Rank Tracker</h3>
            <p className="text-sm text-gray-400">Monitor keyword rankings and SERP positions</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-gray-400">Country</label>
            <select
              value={glCode}
              onChange={(e) => setGlCode(e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500/50 focus:outline-none transition-colors appearance-none cursor-pointer"
            >
              {COUNTRY_OPTIONS.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-gray-400">Keywords to Track</label>
            {keywords.map((keyword, index) => (
              <div key={index} className="flex gap-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => updateKeyword(index, e.target.value)}
                    placeholder={`Keyword ${index + 1}`}
                    className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none transition-colors text-sm"
                  />
                </div>
                {keywords.length > 1 && (
                  <button
                    onClick={() => removeKeyword(index)}
                    className="p-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addKeyword}
              className="w-full py-2 border border-dashed border-gray-600 rounded-lg text-gray-400 hover:text-gray-300 hover:border-gray-500 transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Keyword
            </button>
          </div>
        </div>

        <button
          onClick={trackRankings}
          disabled={isLoading}
          className="w-full mt-4 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Tracking...</span>
            </>
          ) : (
            <>
              <TrendingUp className="w-5 h-5" />
              <span>Track Rankings</span>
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
            {/* Actionable Insights Banner (when not ranking) */}
            {result.actionableInsights && !result.hasRankings && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-effect rounded-xl p-5 bg-gradient-to-br from-amber-600/20 to-orange-800/10 border border-amber-500/30"
              >
                <div className="flex items-start gap-3">
                  <Lightbulb className="w-6 h-6 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-lg font-semibold text-amber-300 mb-2">Getting Started with Rankings</h4>
                    <p className="text-gray-300 text-sm whitespace-pre-line">{result.actionableInsights}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-blue-600/20 to-blue-800/10 border border-blue-500/30">
                <p className="text-sm text-gray-400 mb-1">Total Keywords</p>
                <p className="text-2xl font-bold text-blue-400">{result.summary.totalKeywords}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-emerald-600/20 to-emerald-800/10 border border-emerald-500/30">
                <p className="text-sm text-gray-400 mb-1">Ranking</p>
                <p className="text-2xl font-bold text-emerald-400">{result.summary.keywordsRanking || 0}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-orange-600/20 to-orange-800/10 border border-orange-500/30">
                <p className="text-sm text-gray-400 mb-1">Not Ranking</p>
                <p className="text-2xl font-bold text-orange-400">{result.summary.keywordsNotRanking || 0}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-green-600/20 to-green-800/10 border border-green-500/30">
                <p className="text-sm text-gray-400 mb-1">Top 3</p>
                <p className="text-2xl font-bold text-green-400">{result.summary.top3Rankings || 0}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-cyan-600/20 to-cyan-800/10 border border-cyan-500/30">
                <p className="text-sm text-gray-400 mb-1">Page 1</p>
                <p className="text-2xl font-bold text-cyan-400">{result.summary.page1Rankings || 0}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-purple-600/20 to-purple-800/10 border border-purple-500/30">
                <p className="text-sm text-gray-400 mb-1">Avg Position</p>
                <p className="text-2xl font-bold text-purple-400">
                  {result.summary.avgPosition > 0 ? `#${result.summary.avgPosition}` : '-'}
                </p>
              </div>
            </div>

            {/* SERP Features (if any) */}
            {result.serpFeatures && (result.serpFeatures.localPackAppearances > 0 || result.serpFeatures.featuredSnippets > 0 || result.serpFeatures.peopleAlsoAsk > 0) && (
              <div className="glass-effect rounded-xl p-5">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-400" />
                  SERP Features Detected
                </h4>
                <div className="flex flex-wrap gap-3">
                  {result.serpFeatures.localPackAppearances > 0 && (
                    <span className="px-3 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-lg text-blue-300 text-sm flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Local Pack: {result.serpFeatures.localPackAppearances}
                    </span>
                  )}
                  {result.serpFeatures.featuredSnippets > 0 && (
                    <span className="px-3 py-1.5 bg-yellow-600/20 border border-yellow-500/30 rounded-lg text-yellow-300 text-sm flex items-center gap-2">
                      <Award className="w-4 h-4" />
                      Featured Snippets: {result.serpFeatures.featuredSnippets}
                    </span>
                  )}
                  {result.serpFeatures.peopleAlsoAsk > 0 && (
                    <span className="px-3 py-1.5 bg-purple-600/20 border border-purple-500/30 rounded-lg text-purple-300 text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      People Also Ask: {result.serpFeatures.peopleAlsoAsk}
                    </span>
                  )}
                  {result.serpFeatures.videoPack > 0 && (
                    <span className="px-3 py-1.5 bg-red-600/20 border border-red-500/30 rounded-lg text-red-300 text-sm">
                      Video Pack: {result.serpFeatures.videoPack}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Rankings Chart & Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart or Position Distribution */}
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-400" />
                  {result.hasRankings ? 'Ranking History' : 'Position Distribution'}
                </h4>
                {result.hasRankings && selectedRanking && selectedRanking.currentRank > 0 ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedRanking.history}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="date" stroke="#9CA3AF" fontSize={12} />
                        <YAxis
                          stroke="#9CA3AF"
                          fontSize={12}
                          reversed
                          domain={[1, 'dataMax']}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1F2937',
                            border: '1px solid #374151',
                            borderRadius: '8px'
                          }}
                          formatter={(value: number) => [`#${value}`, 'Position']}
                        />
                        <Line
                          type="monotone"
                          dataKey="rank"
                          stroke="#A855F7"
                          strokeWidth={3}
                          dot={{ fill: '#A855F7', strokeWidth: 2, r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { name: '1-3', value: result.positionDistribution?.positions_1_3 || 0, color: '#10B981' },
                        { name: '4-10', value: result.positionDistribution?.positions_4_10 || 0, color: '#3B82F6' },
                        { name: '11-20', value: result.positionDistribution?.positions_11_20 || 0, color: '#F59E0B' },
                        { name: '21-50', value: result.positionDistribution?.positions_21_50 || 0, color: '#F97316' },
                        { name: '51-100', value: result.positionDistribution?.positions_51_100 || 0, color: '#EF4444' },
                        { name: 'Not Found', value: result.positionDistribution?.not_found || 0, color: '#6B7280' },
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                        <YAxis stroke="#9CA3AF" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1F2937',
                            border: '1px solid #374151',
                            borderRadius: '8px'
                          }}
                        />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                          {[
                            { color: '#10B981' },
                            { color: '#3B82F6' },
                            { color: '#F59E0B' },
                            { color: '#F97316' },
                            { color: '#EF4444' },
                            { color: '#6B7280' },
                          ].map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Rankings List */}
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  Keyword Rankings
                </h4>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                  {result.rankings.map((ranking, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedKeyword(ranking.keyword)}
                      className={`w-full p-3 rounded-lg text-left transition-all ${
                        selectedKeyword === ranking.keyword
                          ? 'bg-purple-600/20 border border-purple-500/30'
                          : 'bg-gray-800/30 hover:bg-gray-800/50 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-white font-medium truncate">{ranking.keyword}</p>
                            {ranking.localPack && (
                              <MapPin className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" title="Local Pack" />
                            )}
                            {ranking.featuredSnippet && (
                              <Award className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" title="Featured Snippet" />
                            )}
                          </div>
                          <p className="text-gray-500 text-xs truncate">
                            {ranking.currentRank > 0 ? ranking.url || ranking.title : 'Not ranking yet'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 ml-4">
                          {ranking.currentRank > 0 ? (
                            <>
                              <span className={`text-lg font-bold ${getRankColor(ranking.currentRank)}`}>
                                #{ranking.currentRank}
                              </span>
                              <div className="flex items-center gap-1">
                                {getChangeIcon(ranking.change)}
                                <span className={`text-sm ${
                                  ranking.change > 0 ? 'text-green-400' :
                                  ranking.change < 0 ? 'text-red-400' : 'text-gray-400'
                                }`}>
                                  {Math.abs(ranking.change)}
                                </span>
                              </div>
                            </>
                          ) : (
                            <span className="text-sm text-gray-500 italic">Not found</span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected Keyword Details */}
            {selectedRanking && (
              <motion.div
                key={selectedKeyword}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-effect rounded-xl p-6"
              >
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Target className="w-5 h-5 text-cyan-400" />
                  Details: {selectedRanking.keyword}
                </h4>

                {selectedRanking.currentRank > 0 ? (
                  // Ranking keyword details
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-3 bg-gray-800/50 rounded-lg">
                        <p className="text-xs text-gray-400">Position</p>
                        <p className={`text-xl font-bold ${getRankColor(selectedRanking.currentRank)}`}>
                          #{selectedRanking.currentRank}
                        </p>
                      </div>
                      <div className="p-3 bg-gray-800/50 rounded-lg">
                        <p className="text-xs text-gray-400">Page</p>
                        <p className="text-xl font-bold text-white">{selectedRanking.page || 1}</p>
                      </div>
                      <div className="p-3 bg-gray-800/50 rounded-lg">
                        <p className="text-xs text-gray-400">Local Pack</p>
                        <p className="text-xl font-bold text-white">{selectedRanking.localPack ? 'Yes' : 'No'}</p>
                      </div>
                      <div className="p-3 bg-gray-800/50 rounded-lg">
                        <p className="text-xs text-gray-400">Featured</p>
                        <p className="text-xl font-bold text-white">{selectedRanking.featuredSnippet ? 'Yes' : 'No'}</p>
                      </div>
                    </div>
                    {selectedRanking.title && (
                      <div className="p-4 bg-gray-800/30 rounded-lg">
                        <p className="text-xs text-gray-400 mb-1">Page Title</p>
                        <p className="text-white">{selectedRanking.title}</p>
                        {selectedRanking.snippet && (
                          <>
                            <p className="text-xs text-gray-400 mt-3 mb-1">Snippet</p>
                            <p className="text-gray-300 text-sm">{selectedRanking.snippet}</p>
                          </>
                        )}
                        {selectedRanking.url && (
                          <a
                            href={selectedRanking.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 mt-3 text-sm text-purple-400 hover:text-purple-300"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            View Page
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  // Not ranking keyword details
                  <div className="space-y-4">
                    <div className="p-4 bg-orange-600/10 border border-orange-500/20 rounded-lg">
                      <p className="text-orange-300 text-sm">
                        Your website is not currently ranking for this keyword in the top 100 results.
                      </p>
                    </div>

                    {/* Top 5 Competitors */}
                    {selectedRanking.top5Competitors && selectedRanking.top5Competitors.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-yellow-400" />
                          Top 5 Competitors for this Keyword
                        </h5>
                        <div className="space-y-2">
                          {selectedRanking.top5Competitors.map((comp, idx) => (
                            <div key={idx} className="p-3 bg-gray-800/30 rounded-lg">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-white font-medium">#{comp.position} - {comp.domain}</span>
                                <a
                                  href={comp.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-purple-400 hover:text-purple-300"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </div>
                              <p className="text-gray-400 text-sm truncate">{comp.title}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Suggested Keywords */}
                    {selectedRanking.suggestedKeywords && selectedRanking.suggestedKeywords.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4 text-amber-400" />
                          Try These Long-Tail Alternatives
                        </h5>
                        <div className="flex flex-wrap gap-2">
                          {selectedRanking.suggestedKeywords.slice(0, 8).map((kw, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1.5 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-300 text-sm hover:bg-gray-800 cursor-pointer"
                              onClick={() => {
                                const newKeywords = [...keywords];
                                if (!newKeywords.includes(kw)) {
                                  newKeywords.push(kw);
                                  setKeywords(newKeywords);
                                }
                              }}
                              title="Click to add to tracking"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Overall Competitors Section */}
            {result.overallCompetitors && result.overallCompetitors.length > 0 && (
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-red-400" />
                  Top Competitors Across Keywords
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {result.overallCompetitors.slice(0, 6).map((comp, idx) => (
                    <div key={idx} className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-medium truncate">{comp.domain}</span>
                        <span className="text-sm text-gray-400">Avg #{comp.averagePosition}</span>
                      </div>
                      <p className="text-xs text-gray-400 mb-2">
                        Outranks you on {comp.rankingsAboveYou} keyword{comp.rankingsAboveYou !== 1 ? 's' : ''}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {comp.keywordsTheyRankFor.slice(0, 3).map((kw, kwIdx) => (
                          <span key={kwIdx} className="text-xs px-2 py-0.5 bg-gray-700/50 rounded text-gray-400 truncate max-w-[120px]">
                            {kw}
                          </span>
                        ))}
                        {comp.keywordsTheyRankFor.length > 3 && (
                          <span className="text-xs px-2 py-0.5 bg-gray-700/50 rounded text-gray-500">
                            +{comp.keywordsTheyRankFor.length - 3}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RankingTrackerTool;
