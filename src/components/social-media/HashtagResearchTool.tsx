import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../utils/authStorage';
import {
  Hash,
  Search,
  Loader2,
  TrendingUp,
  Copy,
  Check,
  Instagram,
  Facebook,
  Twitter,
  Globe,
  Clock,
  Sparkles,
  RefreshCw,
  Download,
  Filter,
  BarChart3,
  User,
  Settings2
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useClientData, useAutoAnalysis } from '../../hooks/useClientData';
import { usePersistedState, useTabState } from '../../hooks/useSectionState';

interface HashtagData {
  hashtag: string;
  count: number;
}

interface PlatformData {
  totalHashtagsFound: number;
  topHashtags: HashtagData[];
}

interface HashtagResult {
  success: boolean;
  timestamp: string;
  requestId: string;
  parameters: {
    platforms: string[];
    keywords: string[];
    location: string;
    trackingPeriod: string;
    numHashtags: number;
  };
  platforms: {
    instagram?: PlatformData;
    facebook?: PlatformData;
    twitter?: PlatformData;
  };
}

// Interface for persisted hashtag research state
interface HashtagResearchPersistedState {
  keywords: string[];
  selectedPlatforms: string[];
  location: string;
  result: HashtagResult | null;
  lastAnalyzedClientId: string | null;
  activePlatform: string;
}

const HashtagResearchTool: React.FC = () => {
  // Client data hooks
  const { clientId, clientName, targetKeywords, location: clientLocation, hasClientData, hasKeywords } = useClientData();
  const { isCustomMode, hasAutoLoaded, setCustomMode, markAsLoaded } = useAutoAnalysis(clientId);

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<HashtagResearchPersistedState>(
    'hashtag-research-tool',
    {
      keywords: [''],
      selectedPlatforms: ['instagram', 'facebook'],
      location: 'global',
      result: null,
      lastAnalyzedClientId: null,
      activePlatform: 'instagram',
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { keywords, selectedPlatforms, location, result, lastAnalyzedClientId, activePlatform } = persistedState;

  // Helper functions to update persisted state
  const setKeywords = useCallback((val: string[]) => setPersistedState({ keywords: val }), [setPersistedState]);
  const setSelectedPlatforms = useCallback((val: string[]) => setPersistedState({ selectedPlatforms: val }), [setPersistedState]);
  const setLocation = useCallback((val: string) => setPersistedState({ location: val }), [setPersistedState]);
  const setResult = useCallback((val: HashtagResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setActivePlatform = useCallback((val: string) => setPersistedState({ activePlatform: val }), [setPersistedState]);

  // Local transient state
  const [trackingPeriod, setTrackingPeriod] = useState('24h');
  const [numHashtags, setNumHashtags] = useState(20);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedHashtag, setCopiedHashtag] = useState<string | null>(null);

  const API_URL = '';

  // Auto-load analysis when client keywords are available
  useEffect(() => {
    if (hasKeywords && !hasAutoLoaded && !isCustomMode) {
      const clientKeywords = targetKeywords.slice(0, 5); // Max 5 keywords
      setKeywords(clientKeywords.length > 0 ? clientKeywords : ['']);
      if (clientLocation) {
        // Map client location to available options
        const locationMapping: Record<string, string> = {
          'United States': 'United States',
          'United Kingdom': 'United Kingdom',
          'India': 'India',
          'Germany': 'Germany',
          'France': 'France',
          'Brazil': 'Brazil',
          'Japan': 'Japan',
          'Australia': 'Australia'
        };
        setLocation(locationMapping[clientLocation] || 'global');
      }
      runAnalysisWithData(clientKeywords, selectedPlatforms, clientLocation || 'global');
      markAsLoaded();
    }
  }, [hasKeywords, hasAutoLoaded, isCustomMode, targetKeywords, clientLocation]);

  // Reset when client changes
  useEffect(() => {
    if (clientId) {
      setResult(null);
      if (hasKeywords) {
        const clientKeywords = targetKeywords.slice(0, 5);
        setKeywords(clientKeywords.length > 0 ? clientKeywords : ['']);
      }
      if (clientLocation) {
        const locationMapping: Record<string, string> = {
          'United States': 'United States',
          'United Kingdom': 'United Kingdom',
          'India': 'India',
          'Germany': 'Germany',
          'France': 'France',
          'Brazil': 'Brazil',
          'Japan': 'Japan',
          'Australia': 'Australia'
        };
        setLocation(locationMapping[clientLocation] || 'global');
      }
    }
  }, [clientId]);

  const platforms = [
    { id: 'instagram', label: 'Instagram', icon: Instagram, color: 'from-purple-600 to-pink-600' },
    { id: 'facebook', label: 'Facebook', icon: Facebook, color: 'from-blue-600 to-blue-700' },
    { id: 'twitter', label: 'X (Twitter)', icon: Twitter, color: 'from-sky-500 to-blue-500' }
  ];

  const locations = [
    { value: 'global', label: 'Global' },
    { value: 'United States', label: 'United States' },
    { value: 'United Kingdom', label: 'United Kingdom' },
    { value: 'India', label: 'India' },
    { value: 'Germany', label: 'Germany' },
    { value: 'France', label: 'France' },
    { value: 'Brazil', label: 'Brazil' },
    { value: 'Japan', label: 'Japan' },
    { value: 'Australia', label: 'Australia' }
  ];

  const trackingPeriods = [
    { value: '6h', label: 'Last 6 Hours' },
    { value: '24h', label: 'Last 24 Hours' },
    { value: '7d', label: 'Last 7 Days' }
  ];

  const addKeyword = () => {
    if (keywords.length < 5) {
      setKeywords([...keywords, '']);
    }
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

  const togglePlatform = (platformId: string) => {
    if (selectedPlatforms.includes(platformId)) {
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter(p => p !== platformId));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, platformId]);
    }
  };

  const runAnalysisWithData = async (
    keywordsList: string[],
    platformsList: string[],
    loc: string
  ) => {
    const validKeywords = keywordsList.filter(k => k.trim() !== '');
    if (validKeywords.length === 0) return;
    if (platformsList.length === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_URL}/api/social-media/trending-hashtags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          platforms: platformsList,
          keywords: validKeywords,
          location: loc,
          trackingPeriod,
          numHashtags,
        }),
      });

      if (!response.ok) throw new Error('Analysis failed');
      const data = await response.json();
      if (data.success && data.data) {
        setResult(data.data);
        setActivePlatform(platformsList[0]);
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Hashtag analysis failed:', err);
      setError(err.message || 'Failed to analyze hashtags. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };


  const runAnalysis = async () => {
    const validKeywords = keywords.filter(k => k.trim() !== '');
    if (validKeywords.length === 0) {
      setError('Please enter at least one keyword');
      return;
    }

    if (selectedPlatforms.length === 0) {
      setError('Please select at least one platform');
      return;
    }

    await runAnalysisWithData(validKeywords, selectedPlatforms, location);
  };

  const copyHashtag = async (hashtag: string) => {
    await navigator.clipboard.writeText(hashtag);
    setCopiedHashtag(hashtag);
    setTimeout(() => setCopiedHashtag(null), 2000);
  };

  const copyAllHashtags = async () => {
    const platformData = result?.platforms[activePlatform as keyof typeof result.platforms];
    if (platformData) {
      const allHashtags = platformData.topHashtags.map(h => h.hashtag).join(' ');
      await navigator.clipboard.writeText(allHashtags);
      setCopiedHashtag('all');
      setTimeout(() => setCopiedHashtag(null), 2000);
    }
  };

  const getPlatformIcon = (platformId: string) => {
    const platform = platforms.find(p => p.id === platformId);
    if (!platform) return null;
    const Icon = platform.icon;
    return <Icon className="w-4 h-4" />;
  };

  const formatCount = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-lg">
              <Hash className="w-5 h-5 text-pink-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Hashtag Research</h3>
              <p className="text-sm text-gray-400">Find trending hashtags for your social media content</p>
            </div>
          </div>

          {/* Client indicator and custom mode toggle */}
          {hasClientData && (
            <div className="flex items-center gap-2">
              {!isCustomMode && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-pink-600/20 rounded-lg">
                  <User className="w-4 h-4 text-pink-400" />
                  <span className="text-sm text-pink-300">{clientName}</span>
                </div>
              )}
              <button
                onClick={() => {
                  setCustomMode(!isCustomMode);
                  if (!isCustomMode) {
                    setKeywords(['']);
                    setLocation('global');
                    setResult(null);
                  } else {
                    if (hasKeywords) {
                      const clientKeywords = targetKeywords.slice(0, 5);
                      setKeywords(clientKeywords.length > 0 ? clientKeywords : ['']);
                      if (clientLocation) {
                        const locationMapping: Record<string, string> = {
                          'United States': 'United States',
                          'United Kingdom': 'United Kingdom',
                          'India': 'India',
                          'Germany': 'Germany',
                          'France': 'France',
                          'Brazil': 'Brazil',
                          'Japan': 'Japan',
                          'Australia': 'Australia'
                        };
                        setLocation(locationMapping[clientLocation] || 'global');
                      }
                      runAnalysisWithData(clientKeywords, selectedPlatforms, clientLocation || 'global');
                    }
                  }
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                  isCustomMode
                    ? 'bg-purple-600/20 text-purple-300 hover:bg-purple-600/30'
                    : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700/70'
                }`}
              >
                <Settings2 className="w-4 h-4" />
                <span className="text-sm">{isCustomMode ? 'Using Custom' : 'Custom Analysis'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Keywords Input */}
        <div className="mb-4">
          <label className="text-sm font-medium text-gray-300 mb-2 block">Keywords</label>
          <div className="space-y-2">
            {keywords.map((keyword, index) => (
              <div key={index} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => updateKeyword(index, e.target.value)}
                    placeholder={`Keyword ${index + 1} (e.g., marketing, fitness, travel)`}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-pink-500/50 focus:outline-none transition-colors"
                  />
                </div>
                {keywords.length > 1 && (
                  <button
                    onClick={() => removeKeyword(index)}
                    className="px-3 py-2 text-gray-400 hover:text-red-400 transition-colors"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
            {keywords.length < 5 && (
              <button
                onClick={addKeyword}
                className="text-sm text-pink-400 hover:text-pink-300 transition-colors"
              >
                + Add another keyword
              </button>
            )}
          </div>
        </div>

        {/* Platform Selection */}
        <div className="mb-4">
          <label className="text-sm font-medium text-gray-300 mb-2 block">Platforms</label>
          <div className="flex flex-wrap gap-2">
            {platforms.map(platform => {
              const Icon = platform.icon;
              const isSelected = selectedPlatforms.includes(platform.id);
              return (
                <button
                  key={platform.id}
                  onClick={() => togglePlatform(platform.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    isSelected
                      ? `bg-gradient-to-r ${platform.color} text-white`
                      : 'bg-gray-800/50 text-gray-400 hover:text-gray-300 border border-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {platform.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Options Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Location</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-pink-500/50 focus:outline-none transition-colors appearance-none"
              >
                {locations.map(loc => (
                  <option key={loc.value} value={loc.value}>{loc.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Time Period</label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <select
                value={trackingPeriod}
                onChange={(e) => setTrackingPeriod(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-pink-500/50 focus:outline-none transition-colors appearance-none"
              >
                {trackingPeriods.map(period => (
                  <option key={period.value} value={period.value}>{period.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Results Count</label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <select
                value={numHashtags}
                onChange={(e) => setNumHashtags(Number(e.target.value))}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-pink-500/50 focus:outline-none transition-colors appearance-none"
              >
                <option value={10}>Top 10</option>
                <option value={20}>Top 20</option>
                <option value={30}>Top 30</option>
                <option value={50}>Top 50</option>
              </select>
            </div>
          </div>
        </div>

        <button
          onClick={runAnalysis}
          disabled={isLoading}
          className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Finding Hashtags...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>Find Trending Hashtags</span>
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
            {/* Platform Tabs */}
            <div className="flex gap-2 bg-gray-800/50 p-1.5 rounded-xl">
              {selectedPlatforms.map(platformId => {
                const platform = platforms.find(p => p.id === platformId);
                const platformData = result.platforms[platformId as keyof typeof result.platforms];
                if (!platform) return null;
                const Icon = platform.icon;

                return (
                  <button
                    key={platformId}
                    onClick={() => setActivePlatform(platformId)}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                      activePlatform === platformId
                        ? `bg-gradient-to-r ${platform.color} text-white`
                        : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{platform.label}</span>
                    {platformData && (
                      <span className="ml-1 text-xs opacity-75">
                        ({platformData.totalHashtagsFound})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Platform Results */}
            {result.platforms[activePlatform as keyof typeof result.platforms] && (
              <div className="space-y-6">
                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="glass-effect rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-white mb-1">
                      {result.platforms[activePlatform as keyof typeof result.platforms]?.totalHashtagsFound || 0}
                    </div>
                    <div className="text-sm text-gray-400">Total Found</div>
                  </div>
                  <div className="glass-effect rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-pink-400 mb-1">
                      {result.platforms[activePlatform as keyof typeof result.platforms]?.topHashtags.length || 0}
                    </div>
                    <div className="text-sm text-gray-400">Top Hashtags</div>
                  </div>
                  <div className="glass-effect rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-purple-400 mb-1">
                      {formatCount(
                        result.platforms[activePlatform as keyof typeof result.platforms]?.topHashtags
                          .reduce((sum, h) => sum + h.count, 0) || 0
                      )}
                    </div>
                    <div className="text-sm text-gray-400">Total Mentions</div>
                  </div>
                  <div className="glass-effect rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-blue-400 mb-1">
                      {result.parameters.trackingPeriod}
                    </div>
                    <div className="text-sm text-gray-400">Time Period</div>
                  </div>
                </div>

                {/* Chart */}
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-pink-400" />
                    Hashtag Popularity
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={result.platforms[activePlatform as keyof typeof result.platforms]?.topHashtags.slice(0, 10)}
                        layout="vertical"
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis type="number" stroke="#9CA3AF" />
                        <YAxis
                          dataKey="hashtag"
                          type="category"
                          stroke="#9CA3AF"
                          width={100}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1F2937',
                            border: '1px solid #374151',
                            borderRadius: '8px'
                          }}
                          formatter={(value: number) => [formatCount(value), 'Mentions']}
                        />
                        <Bar
                          dataKey="count"
                          fill="url(#hashtagGradient)"
                          radius={[0, 4, 4, 0]}
                        />
                        <defs>
                          <linearGradient id="hashtagGradient" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#9333EA" />
                            <stop offset="100%" stopColor="#EC4899" />
                          </linearGradient>
                        </defs>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Hashtag Grid */}
                <div className="glass-effect rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                      <Hash className="w-5 h-5 text-pink-400" />
                      Trending Hashtags
                    </h4>
                    <button
                      onClick={copyAllHashtags}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-lg text-purple-400 text-sm font-medium hover:bg-purple-600/30 transition-colors flex items-center gap-2"
                    >
                      {copiedHashtag === 'all' ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied All!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy All
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {result.platforms[activePlatform as keyof typeof result.platforms]?.topHashtags.map((hashtag, index) => (
                      <motion.button
                        key={hashtag.hashtag}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.02 }}
                        onClick={() => copyHashtag(hashtag.hashtag)}
                        className={`group relative px-3 py-2 rounded-lg font-medium transition-all ${
                          index < 3
                            ? 'bg-gradient-to-r from-purple-600/30 to-pink-600/30 border border-purple-500/30 text-white'
                            : index < 10
                            ? 'bg-purple-600/20 border border-purple-500/20 text-purple-300'
                            : 'bg-gray-800/50 border border-gray-700 text-gray-300'
                        } hover:scale-105`}
                      >
                        <span className="flex items-center gap-2">
                          {hashtag.hashtag}
                          <span className={`text-xs ${
                            index < 3 ? 'text-pink-300' : 'text-gray-500'
                          }`}>
                            {formatCount(hashtag.count)}
                          </span>
                          {copiedHashtag === hashtag.hashtag ? (
                            <Check className="w-3 h-3 text-green-400" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          )}
                        </span>
                        {index < 3 && (
                          <div className="absolute -top-2 -right-2 w-5 h-5 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                            {index + 1}
                          </div>
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Copy Section */}
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4">Ready to Copy</h4>
                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <p className="text-gray-300 text-sm leading-relaxed break-all">
                      {result.platforms[activePlatform as keyof typeof result.platforms]?.topHashtags
                        .slice(0, 30)
                        .map(h => h.hashtag)
                        .join(' ')}
                    </p>
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={() => {
                        const hashtags = result.platforms[activePlatform as keyof typeof result.platforms]?.topHashtags
                          .slice(0, 30)
                          .map(h => h.hashtag)
                          .join(' ');
                        if (hashtags) {
                          navigator.clipboard.writeText(hashtags);
                          setCopiedHashtag('section');
                          setTimeout(() => setCopiedHashtag(null), 2000);
                        }
                      }}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                    >
                      {copiedHashtag === 'section' ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy Hashtags
                        </>
                      )}
                    </button>
                    <span className="text-sm text-gray-500 flex items-center">
                      {result.platforms[activePlatform as keyof typeof result.platforms]?.topHashtags.length} hashtags ready for your {activePlatform} post
                    </span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HashtagResearchTool;
