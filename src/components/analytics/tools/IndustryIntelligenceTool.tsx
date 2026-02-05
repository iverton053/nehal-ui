import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  Globe2,
  TrendingUp,
  TrendingDown,
  Loader2,
  Calendar,
  MapPin,
  BarChart3,
  LineChart as LineChartIcon,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Layers,
  RefreshCw,
  User,
  Settings2
} from 'lucide-react';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';
import { usePersistedState } from '../../../hooks/useSectionState';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

interface PricePoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface MarketResult {
  request: {
    market: string;
    location: string;
    timeRange: string;
    symbol: string;
    fromDateString: string;
    toDateString: string;
  };
  summary: {
    firstClose: number;
    lastClose: number;
    change: number;
    pctChange: number;
    high: number;
    low: number;
    avgClose: number;
    volatilityStd: number;
    dataPoints: number;
    sourcesUsed: string[];
    aggregation: string;
  };
  analysis: string;
  prices: PricePoint[];
}

// Interface for persisted industry intelligence state
interface IndustryIntelligencePersistedState {
  market: string;
  location: string;
  timeRange: string;
  result: MarketResult | null;
  lastAnalyzedClientId: string | null;
}

const IndustryIntelligenceTool: React.FC = () => {
  // Client data hooks
  const { clientId, clientName, industry, location: clientLocation, hasClientData } = useClientData();
  const { isCustomMode, hasAutoLoaded, setCustomMode, markAsLoaded } = useAutoAnalysis(clientId);

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<IndustryIntelligencePersistedState>(
    'industry-intelligence-tool',
    {
      market: 'technology',
      location: 'United States',
      timeRange: '3M',
      result: null,
      lastAnalyzedClientId: null,
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { market, location, timeRange, result, lastAnalyzedClientId } = persistedState;

  // Helper functions to update persisted state
  const setMarket = useCallback((val: string) => setPersistedState({ market: val }), [setPersistedState]);
  const setLocation = useCallback((val: string) => setPersistedState({ location: val }), [setPersistedState]);
  const setTimeRange = useCallback((val: string) => setPersistedState({ timeRange: val }), [setPersistedState]);
  const setResult = useCallback((val: MarketResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);

  // Local transient state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartType, setChartType] = useState<'line' | 'area'>('area');

  // Use direct N8N webhook like PerformanceAnalyticsTool
  const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL?.replace('/keyword-analysis', '').replace('/performance-intelligence', '') || 'https://mustan-kalu.app.n8n.cloud/webhook';

  // Map client industry to market options
  const mapIndustryToMarket = (ind: string): string => {
    const lowerInd = ind.toLowerCase();
    if (lowerInd.includes('tech') || lowerInd.includes('software') || lowerInd.includes('it')) return 'technology';
    if (lowerInd.includes('health') || lowerInd.includes('medical') || lowerInd.includes('pharma')) return 'healthcare';
    if (lowerInd.includes('financ') || lowerInd.includes('bank') || lowerInd.includes('insurance')) return 'financials';
    if (lowerInd.includes('energy') || lowerInd.includes('oil') || lowerInd.includes('gas')) return 'energy';
    if (lowerInd.includes('consumer') || lowerInd.includes('retail') || lowerInd.includes('ecommerce')) return 'consumer goods';
    if (lowerInd.includes('industrial') || lowerInd.includes('manufacturing')) return 'industrials';
    if (lowerInd.includes('real estate') || lowerInd.includes('property')) return 'real estate';
    if (lowerInd.includes('commun') || lowerInd.includes('media') || lowerInd.includes('telecom')) return 'communications';
    return 'technology'; // default
  };

  // Auto-load analysis when client industry is available
  useEffect(() => {
    if (industry && !hasAutoLoaded && !isCustomMode) {
      const mappedMarket = mapIndustryToMarket(industry);
      const loc = clientLocation || 'United States';
      setMarket(mappedMarket);
      setLocation(loc);
      runAnalysisWithData(mappedMarket, loc, timeRange);
      markAsLoaded();
    }
  }, [industry, hasAutoLoaded, isCustomMode, clientLocation]);

  // Reset when client changes
  useEffect(() => {
    if (clientId) {
      setResult(null);
      if (industry) {
        const mappedMarket = mapIndustryToMarket(industry);
        setMarket(mappedMarket);
      }
      if (clientLocation) {
        setLocation(clientLocation);
      }
    }
  }, [clientId]);

  const markets = [
    { value: 'technology', label: 'Technology Sector' },
    { value: 'healthcare', label: 'Healthcare' },
    { value: 'financials', label: 'Financials' },
    { value: 'energy', label: 'Energy' },
    { value: 'consumer goods', label: 'Consumer Goods' },
    { value: 'industrials', label: 'Industrials' },
    { value: 'real estate', label: 'Real Estate' },
    { value: 'communications', label: 'Communications' },
    { value: 'gold', label: 'Gold' },
    { value: 'oil', label: 'Crude Oil' },
    { value: 'crypto', label: 'Cryptocurrency' },
    { value: 'sp500', label: 'S&P 500' },
    { value: 'nasdaq', label: 'NASDAQ' },
    { value: 'dow jones', label: 'Dow Jones' }
  ];

  const locations = [
    'United States', 'United Kingdom', 'Canada', 'Germany', 'France',
    'Japan', 'India', 'China', 'Australia', 'Brazil'
  ];

  const timeRanges = [
    { value: '1W', label: '1 Week' },
    { value: '1M', label: '1 Month' },
    { value: '3M', label: '3 Months' },
    { value: '6M', label: '6 Months' },
    { value: '1Y', label: '1 Year' },
    { value: '2Y', label: '2 Years' }
  ];

  const runAnalysisWithData = async (marketVal: string, locationVal: string, timeRangeVal: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // Call N8N webhook directly
      const response = await fetch(`${N8N_WEBHOOK_URL}/market-analysis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          market: marketVal,
          location: locationVal,
          time_range: timeRangeVal,
        }),
      });

      if (!response.ok) throw new Error('Analysis failed');

      // Safe JSON parsing - handle non-JSON responses
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('Market Analysis service temporarily unavailable. Please try again later.');
      }

      // Check for async/production mode response from n8n
      if (data.message === 'Workflow was started' || data.message === 'Workflow execution finished') {
        throw new Error('The workflow is still processing. Please ensure the n8n webhook is configured to respond when the workflow finishes.');
      }

      // Handle both direct n8n response and wrapped response formats
      const resultData = data.data || data;
      if (resultData && (resultData.trends || resultData.analysis || resultData.market_data || resultData.market_trends)) {
        setResult(resultData);
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Market analysis failed:', err);
      setError(err.message || 'Failed to analyze market data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const runAnalysis = async () => {
    await runAnalysisWithData(market, location, timeRange);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(value);
  };

  const formatVolume = (value: number) => {
    if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)}B`;
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toString();
  };

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600/20 rounded-lg">
              <Globe2 className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Industry Intelligence</h3>
              <p className="text-sm text-gray-400">Track market trends and industry performance</p>
            </div>
          </div>

          {/* Client indicator and custom mode toggle */}
          {hasClientData && (
            <div className="flex items-center gap-2">
              {!isCustomMode && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600/20 rounded-lg">
                  <User className="w-4 h-4 text-indigo-400" />
                  <span className="text-sm text-indigo-300">{clientName}</span>
                </div>
              )}
              <button
                onClick={() => {
                  setCustomMode(!isCustomMode);
                  if (!isCustomMode) {
                    setMarket('technology');
                    setLocation('United States');
                    setResult(null);
                  } else {
                    if (industry) {
                      const mappedMarket = mapIndustryToMarket(industry);
                      setMarket(mappedMarket);
                      setLocation(clientLocation || 'United States');
                      runAnalysisWithData(mappedMarket, clientLocation || 'United States', timeRange);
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="relative">
            <Layers className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <select
              value={market}
              onChange={(e) => setMarket(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-indigo-500/50 focus:outline-none transition-colors appearance-none"
            >
              {markets.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-indigo-500/50 focus:outline-none transition-colors appearance-none"
            >
              {locations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-indigo-500/50 focus:outline-none transition-colors appearance-none"
            >
              {timeRanges.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={runAnalysis}
          disabled={isLoading}
          className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing Market...</span>
            </>
          ) : (
            <>
              <BarChart3 className="w-5 h-5" />
              <span>Analyze Market Trends</span>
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-effect rounded-xl p-4">
                <div className="text-sm text-gray-400 mb-1">Current Price</div>
                <div className="text-2xl font-bold text-white">{formatCurrency(result.summary.lastClose)}</div>
                <div className={`flex items-center gap-1 text-sm mt-1 ${
                  result.summary.pctChange >= 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {result.summary.pctChange >= 0 ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                  {result.summary.pctChange}%
                </div>
              </div>

              <div className="glass-effect rounded-xl p-4">
                <div className="text-sm text-gray-400 mb-1">Period Change</div>
                <div className={`text-2xl font-bold ${
                  result.summary.change >= 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {result.summary.change >= 0 ? '+' : ''}{formatCurrency(result.summary.change)}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  From {formatCurrency(result.summary.firstClose)}
                </div>
              </div>

              <div className="glass-effect rounded-xl p-4">
                <div className="text-sm text-gray-400 mb-1">Period High</div>
                <div className="text-2xl font-bold text-green-400">{formatCurrency(result.summary.high)}</div>
                <div className="text-sm text-gray-500 mt-1">
                  Range: {formatCurrency(result.summary.low)} - {formatCurrency(result.summary.high)}
                </div>
              </div>

              <div className="glass-effect rounded-xl p-4">
                <div className="text-sm text-gray-400 mb-1">Volatility</div>
                <div className="text-2xl font-bold text-purple-400">{result.summary.volatilityStd}%</div>
                <div className="text-sm text-gray-500 mt-1">
                  {result.summary.dataPoints} data points
                </div>
              </div>
            </div>

            {/* Analysis Summary */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className={`p-2 rounded-lg ${
                  result.summary.pctChange >= 5 ? 'bg-green-600/20' :
                  result.summary.pctChange >= 0 ? 'bg-blue-600/20' :
                  result.summary.pctChange >= -5 ? 'bg-yellow-600/20' : 'bg-red-600/20'
                }`}>
                  {result.summary.pctChange >= 0 ? (
                    <TrendingUp className={`w-5 h-5 ${
                      result.summary.pctChange >= 5 ? 'text-green-400' : 'text-blue-400'
                    }`} />
                  ) : (
                    <TrendingDown className={`w-5 h-5 ${
                      result.summary.pctChange >= -5 ? 'text-yellow-400' : 'text-red-400'
                    }`} />
                  )}
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-white">Market Analysis</h4>
                  <p className="text-sm text-gray-400">
                    {result.request.symbol} • {result.request.fromDateString} to {result.request.toDateString}
                  </p>
                </div>
              </div>
              <p className="text-gray-300 leading-relaxed">{result.analysis}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {result.summary.sourcesUsed.map(source => (
                  <span key={source} className="px-3 py-1 bg-gray-700/50 rounded-full text-xs text-gray-400">
                    {source}
                  </span>
                ))}
              </div>
            </div>

            {/* Price Chart */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-indigo-400" />
                  Price History
                </h4>
                <div className="flex gap-2">
                  <button
                    onClick={() => setChartType('line')}
                    className={`p-2 rounded-lg transition-colors ${
                      chartType === 'line'
                        ? 'bg-indigo-600/20 text-indigo-400'
                        : 'bg-gray-700/50 text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    <LineChartIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setChartType('area')}
                    className={`p-2 rounded-lg transition-colors ${
                      chartType === 'area'
                        ? 'bg-indigo-600/20 text-indigo-400'
                        : 'bg-gray-700/50 text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'area' ? (
                    <AreaChart data={result.prices}>
                      <defs>
                        <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="date"
                        stroke="#9CA3AF"
                        tickFormatter={(value) => {
                          const date = new Date(value);
                          return `${date.getMonth() + 1}/${date.getDate()}`;
                        }}
                      />
                      <YAxis
                        stroke="#9CA3AF"
                        domain={['dataMin - 5', 'dataMax + 5']}
                        tickFormatter={(value) => `$${value}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [formatCurrency(value), 'Close']}
                        labelFormatter={(label) => `Date: ${label}`}
                      />
                      <Area
                        type="monotone"
                        dataKey="close"
                        stroke="#6366F1"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorClose)"
                      />
                    </AreaChart>
                  ) : (
                    <LineChart data={result.prices}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="date"
                        stroke="#9CA3AF"
                        tickFormatter={(value) => {
                          const date = new Date(value);
                          return `${date.getMonth() + 1}/${date.getDate()}`;
                        }}
                      />
                      <YAxis
                        stroke="#9CA3AF"
                        domain={['dataMin - 5', 'dataMax + 5']}
                        tickFormatter={(value) => `$${value}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [formatCurrency(value)]}
                        labelFormatter={(label) => `Date: ${label}`}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="high"
                        stroke="#10B981"
                        strokeWidth={1}
                        dot={false}
                        name="High"
                      />
                      <Line
                        type="monotone"
                        dataKey="close"
                        stroke="#6366F1"
                        strokeWidth={2}
                        dot={false}
                        name="Close"
                      />
                      <Line
                        type="monotone"
                        dataKey="low"
                        stroke="#EF4444"
                        strokeWidth={1}
                        dot={false}
                        name="Low"
                      />
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Volume Chart */}
            <div className="glass-effect rounded-xl p-6">
              <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-cyan-400" />
                Trading Volume
              </h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.prices}>
                    <defs>
                      <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#06B6D4" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="date"
                      stroke="#9CA3AF"
                      tickFormatter={(value) => {
                        const date = new Date(value);
                        return `${date.getMonth() + 1}/${date.getDate()}`;
                      }}
                    />
                    <YAxis
                      stroke="#9CA3AF"
                      tickFormatter={(value) => formatVolume(value)}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1F2937',
                        border: '1px solid #374151',
                        borderRadius: '8px'
                      }}
                      formatter={(value: number) => [formatVolume(value), 'Volume']}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="volume"
                      stroke="#06B6D4"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorVolume)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Key Metrics Grid */}
            <div className="glass-effect rounded-xl p-6">
              <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-yellow-400" />
                Key Metrics
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                  <div className="text-sm text-gray-400 mb-1">Average Close</div>
                  <div className="text-xl font-bold text-white">{formatCurrency(result.summary.avgClose)}</div>
                </div>
                <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                  <div className="text-sm text-gray-400 mb-1">Period Low</div>
                  <div className="text-xl font-bold text-red-400">{formatCurrency(result.summary.low)}</div>
                </div>
                <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                  <div className="text-sm text-gray-400 mb-1">Period High</div>
                  <div className="text-xl font-bold text-green-400">{formatCurrency(result.summary.high)}</div>
                </div>
                <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                  <div className="text-sm text-gray-400 mb-1">Price Range</div>
                  <div className="text-xl font-bold text-purple-400">
                    {formatCurrency(result.summary.high - result.summary.low)}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default IndustryIntelligenceTool;
