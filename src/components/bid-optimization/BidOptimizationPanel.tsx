/**
 * Bid Optimization Panel
 *
 * Dashboard for bid optimization including dayparting analysis,
 * bid recommendations, and optimization opportunities.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  DollarSign,
  Target,
  RefreshCw,
  Activity,
  BarChart3,
  Zap,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  Sun,
  Moon,
  Calendar,
  Sliders,
  PieChart,
  Info
} from 'lucide-react';
import { useBidOptimizationStore } from '../../stores/bidOptimizationStore';
import type {
  DaypartingCampaign,
  BidRecommendation,
  HourlyPerformanceData
} from '../../services/bidOptimizationService';

type TabType = 'overview' | 'dayparting' | 'bids' | 'opportunities';

const BidOptimizationPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  const {
    daypartingCampaigns,
    totalPotentialSavings,
    selectedDayparting,
    bidSummary,
    bidRecommendations,
    optimizationSummary,
    loading,
    error,
    fetchDaypartingReport,
    fetchBidRecommendations,
    fetchOptimizationSummary,
    fetchCampaignDayparting,
    clearSelectedCampaign,
    clearError
  } = useBidOptimizationStore();

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = () => {
    fetchDaypartingReport();
    fetchBidRecommendations();
    fetchOptimizationSummary();
  };

  const handleRefresh = () => {
    clearSelectedCampaign();
    loadAllData();
  };

  const handleSelectCampaign = async (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    await fetchCampaignDayparting(campaignId);
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'dayparting', label: 'Dayparting', icon: Clock, count: daypartingCampaigns.length },
    { id: 'bids', label: 'Bid Recommendations', icon: DollarSign, count: bidRecommendations.filter(r => Math.abs(r.adjustmentPercent) > 5).length },
    { id: 'opportunities', label: 'Opportunities', icon: Zap, count: optimizationSummary?.topOpportunities?.length || 0 }
  ];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const formatHour = (hour: number) => {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour < 12) return `${hour} AM`;
    return `${hour - 12} PM`;
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'positive': return 'text-green-400 bg-green-500/20';
      case 'negative': return 'text-red-400 bg-red-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getAdjustmentColor = (percent: number) => {
    if (percent > 10) return 'text-green-400';
    if (percent > 0) return 'text-green-300';
    if (percent < -10) return 'text-red-400';
    if (percent < 0) return 'text-red-300';
    return 'text-gray-400';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-400';
    if (confidence >= 60) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Potential Savings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-green-400">
            {formatCurrency(optimizationSummary?.totalPotentialSavings || totalPotentialSavings)}
          </h3>
          <p className="text-gray-400 text-sm">Potential Savings</p>
        </motion.div>

        {/* Campaigns Needing Attention */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-orange-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {optimizationSummary?.campaignsNeedingAttention || 0}
          </h3>
          <p className="text-gray-400 text-sm">Campaigns Needing Attention</p>
        </motion.div>

        {/* Bid Increase Recommendations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {optimizationSummary?.bidRecommendations?.increase || bidSummary?.increaseBid || 0}
          </h3>
          <p className="text-gray-400 text-sm">Increase Bid Recommendations</p>
        </motion.div>

        {/* Bid Decrease Recommendations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-red-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {optimizationSummary?.bidRecommendations?.decrease || bidSummary?.decreaseBid || 0}
          </h3>
          <p className="text-gray-400 text-sm">Decrease Bid Recommendations</p>
        </motion.div>
      </div>

      {/* Bid Summary Breakdown */}
      {bidSummary && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Bid Recommendation Summary</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-center">
              <ArrowUpRight className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-green-400">{bidSummary.increaseBid}</p>
              <p className="text-gray-400 text-sm">Increase Bid</p>
            </div>
            <div className="bg-gray-500/10 border border-gray-500/30 rounded-lg p-4 text-center">
              <Sliders className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-gray-300">{bidSummary.maintain}</p>
              <p className="text-gray-400 text-sm">Maintain</p>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center">
              <ArrowDownRight className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-red-400">{bidSummary.decreaseBid}</p>
              <p className="text-gray-400 text-sm">Decrease Bid</p>
            </div>
          </div>
        </div>
      )}

      {/* Top Opportunities */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Top Optimization Opportunities</h3>
          <button
            onClick={() => setActiveTab('opportunities')}
            className="text-purple-400 text-sm flex items-center hover:text-purple-300"
          >
            View All <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </div>
        {optimizationSummary?.topOpportunities && optimizationSummary.topOpportunities.length > 0 ? (
          <div className="space-y-3">
            {optimizationSummary.topOpportunities.slice(0, 5).map((opp, index) => (
              <div
                key={opp.campaignId || index}
                className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  {opp.type === 'dayparting' ? (
                    <Clock className="w-5 h-5 text-purple-400" />
                  ) : (
                    <DollarSign className="w-5 h-5 text-blue-400" />
                  )}
                  <div>
                    <p className="text-white font-medium">{opp.campaignName}</p>
                    <p className="text-gray-400 text-xs capitalize">{opp.type.replace('_', ' ')}</p>
                  </div>
                </div>
                <span className="text-green-400 font-medium">
                  {opp.type === 'dayparting' ? formatCurrency(opp.impact) : `${opp.impact.toFixed(0)}%`}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
            <p className="text-gray-400">All campaigns are optimized</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderHourlyChart = (hourlyData: HourlyPerformanceData[]) => {
    const maxConversions = Math.max(...hourlyData.map(h => h.conversions), 1);

    return (
      <div className="mt-4">
        <div className="flex items-end justify-between h-32 space-x-1">
          {hourlyData.map((hour, index) => {
            const height = (hour.conversions / maxConversions) * 100;
            const isBusinessHour = index >= 9 && index <= 17;
            const isPeak = hour.conversionRate > 3;

            return (
              <div
                key={index}
                className="flex-1 flex flex-col items-center group relative"
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    isPeak ? 'bg-green-500' : isBusinessHour ? 'bg-purple-500' : 'bg-gray-600'
                  }`}
                  style={{ height: `${Math.max(height, 5)}%` }}
                />
                {index % 4 === 0 && (
                  <span className="text-xs text-gray-500 mt-1">{formatHour(index)}</span>
                )}

                {/* Tooltip */}
                <div className="absolute bottom-full mb-2 hidden group-hover:block z-10">
                  <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 text-xs whitespace-nowrap">
                    <p className="text-white font-medium">{formatHour(index)}</p>
                    <p className="text-gray-400">Conv: {hour.conversions}</p>
                    <p className="text-gray-400">CTR: {hour.ctr.toFixed(2)}%</p>
                    <p className="text-gray-400">Spend: {formatCurrency(hour.spend)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center space-x-6 mt-4 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded" />
            <span className="text-gray-400">Peak Hours</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-purple-500 rounded" />
            <span className="text-gray-400">Business Hours</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-600 rounded" />
            <span className="text-gray-400">Off Hours</span>
          </div>
        </div>
      </div>
    );
  };

  const renderDayparting = () => (
    <div className="space-y-4">
      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-5">
          <DollarSign className="w-8 h-8 text-green-400 mb-2" />
          <p className="text-2xl font-bold text-green-400">{formatCurrency(totalPotentialSavings)}</p>
          <p className="text-gray-400 text-sm">Total Potential Savings</p>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-5">
          <Sun className="w-8 h-8 text-purple-400 mb-2" />
          <p className="text-2xl font-bold text-white">{daypartingCampaigns.length}</p>
          <p className="text-gray-400 text-sm">Campaigns Analyzed</p>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-5">
          <Clock className="w-8 h-8 text-blue-400 mb-2" />
          <p className="text-2xl font-bold text-white">
            {daypartingCampaigns.filter(c => c.recommendations.length > 0).length}
          </p>
          <p className="text-gray-400 text-sm">With Recommendations</p>
        </div>
      </div>

      {/* Campaign List */}
      {loading.dayparting ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : daypartingCampaigns.length > 0 ? (
        <div className="space-y-4">
          {daypartingCampaigns.map((campaign, index) => (
            <motion.div
              key={campaign.campaignId || index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-dark-card border border-dark-border rounded-xl p-5"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="text-white font-medium">{campaign.campaignName}</h4>
                  <p className="text-gray-400 text-sm">{campaign.platform}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-green-400 font-medium">{formatCurrency(campaign.potentialSavings)}</p>
                    <p className="text-gray-400 text-xs">Potential Savings</p>
                  </div>
                  <button
                    onClick={() => handleSelectCampaign(campaign.campaignId)}
                    className="px-3 py-1 bg-purple-600/20 text-purple-400 rounded-lg text-sm hover:bg-purple-600/30"
                  >
                    Details
                  </button>
                </div>
              </div>

              {/* Analysis Summary */}
              <div className="grid grid-cols-4 gap-3 mb-4">
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-400 text-xs">Best Hours</p>
                  <p className="text-green-400 font-medium text-sm">
                    {campaign.analysis.bestHours.slice(0, 3).map(h => formatHour(h)).join(', ')}
                  </p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-400 text-xs">Worst Hours</p>
                  <p className="text-red-400 font-medium text-sm">
                    {campaign.analysis.worstHours.slice(0, 3).map(h => formatHour(h)).join(', ')}
                  </p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-400 text-xs">Peak Window</p>
                  <p className="text-purple-400 font-medium text-sm">
                    {formatHour(campaign.analysis.peakPerformanceWindow.start)} - {formatHour(campaign.analysis.peakPerformanceWindow.end)}
                  </p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-400 text-xs">Best Days</p>
                  <p className="text-blue-400 font-medium text-sm">
                    {campaign.analysis.bestDays.slice(0, 2).join(', ')}
                  </p>
                </div>
              </div>

              {/* Hourly Chart */}
              {campaign.hourlyBreakdown && campaign.hourlyBreakdown.length > 0 && renderHourlyChart(campaign.hourlyBreakdown)}

              {/* Recommendations */}
              {campaign.recommendations && campaign.recommendations.length > 0 && (
                <div className="border-t border-gray-700 pt-4 mt-4">
                  <p className="text-gray-400 text-xs mb-2">Recommendations:</p>
                  <div className="space-y-2">
                    {campaign.recommendations.slice(0, 3).map((rec, i) => (
                      <div key={i} className="flex items-start space-x-2">
                        {rec.type === 'increase_bid' ? (
                          <ArrowUpRight className="w-4 h-4 text-green-400 mt-0.5" />
                        ) : rec.type === 'decrease_bid' ? (
                          <ArrowDownRight className="w-4 h-4 text-red-400 mt-0.5" />
                        ) : rec.type === 'pause' ? (
                          <Moon className="w-4 h-4 text-orange-400 mt-0.5" />
                        ) : (
                          <Clock className="w-4 h-4 text-purple-400 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className="text-gray-300 text-sm">{rec.reason}</p>
                          {rec.adjustmentPercent && (
                            <span className={`text-xs ${rec.adjustmentPercent > 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {rec.adjustmentPercent > 0 ? '+' : ''}{rec.adjustmentPercent}% adjustment
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Dayparting Data</h3>
          <p className="text-gray-400">Create campaigns to start dayparting analysis</p>
        </div>
      )}
    </div>
  );

  const renderBids = () => (
    <div className="space-y-4">
      {/* Summary */}
      {bidSummary && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Bid Adjustment Summary</h3>
            <span className="text-gray-400 text-sm">{bidSummary.total} campaigns analyzed</span>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="flex items-center space-x-3 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
              <ArrowUpRight className="w-6 h-6 text-green-400" />
              <div>
                <p className="text-2xl font-bold text-green-400">{bidSummary.increaseBid}</p>
                <p className="text-gray-400 text-xs">Increase Bid</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-gray-500/10 border border-gray-500/30 rounded-lg">
              <Sliders className="w-6 h-6 text-gray-400" />
              <div>
                <p className="text-2xl font-bold text-gray-300">{bidSummary.maintain}</p>
                <p className="text-gray-400 text-xs">Maintain</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <ArrowDownRight className="w-6 h-6 text-red-400" />
              <div>
                <p className="text-2xl font-bold text-red-400">{bidSummary.decreaseBid}</p>
                <p className="text-gray-400 text-xs">Decrease Bid</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recommendations List */}
      {loading.bids ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : bidRecommendations.length > 0 ? (
        <div className="space-y-4">
          {bidRecommendations.map((rec, index) => (
            <motion.div
              key={rec.campaignId || index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-dark-card border border-dark-border rounded-xl p-5"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="text-white font-medium">{rec.campaignName}</h4>
                  <p className="text-gray-400 text-sm">{rec.platform}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className={`text-xl font-bold ${getAdjustmentColor(rec.adjustmentPercent)}`}>
                      {rec.adjustmentPercent > 0 ? '+' : ''}{rec.adjustmentPercent.toFixed(1)}%
                    </p>
                    <p className="text-gray-400 text-xs">Adjustment</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-medium ${getConfidenceColor(rec.confidence)}`}>
                      {rec.confidence}%
                    </p>
                    <p className="text-gray-400 text-xs">Confidence</p>
                  </div>
                </div>
              </div>

              {/* Bid Comparison */}
              <div className="flex items-center justify-center space-x-8 mb-4 p-4 bg-gray-800/50 rounded-lg">
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Current Bid</p>
                  <p className="text-2xl font-bold text-white">{formatCurrency(rec.currentBid)}</p>
                </div>
                <div className="flex items-center">
                  {rec.adjustmentPercent > 0 ? (
                    <ArrowUpRight className="w-8 h-8 text-green-400" />
                  ) : rec.adjustmentPercent < 0 ? (
                    <ArrowDownRight className="w-8 h-8 text-red-400" />
                  ) : (
                    <Sliders className="w-8 h-8 text-gray-400" />
                  )}
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Recommended Bid</p>
                  <p className={`text-2xl font-bold ${getAdjustmentColor(rec.adjustmentPercent)}`}>
                    {formatCurrency(rec.recommendedBid)}
                  </p>
                </div>
              </div>

              {/* Factors */}
              <div className="mb-4">
                <p className="text-gray-400 text-xs mb-2">Factors Affecting Recommendation:</p>
                <div className="grid grid-cols-2 gap-2">
                  {rec.factors.map((factor, i) => (
                    <div
                      key={i}
                      className={`flex items-center space-x-2 p-2 rounded-lg ${getImpactColor(factor.impact)}`}
                    >
                      {factor.impact === 'positive' ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : factor.impact === 'negative' ? (
                        <AlertCircle className="w-4 h-4" />
                      ) : (
                        <Info className="w-4 h-4" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium">{factor.name}</p>
                        <p className="text-xs opacity-80">{factor.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Expected Outcome */}
              <div className="border-t border-gray-700 pt-4">
                <p className="text-gray-400 text-xs mb-2">Expected Outcome:</p>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: 'Impressions', value: rec.expectedOutcome.impressionChange },
                    { label: 'Clicks', value: rec.expectedOutcome.clickChange },
                    { label: 'Conversions', value: rec.expectedOutcome.conversionChange },
                    { label: 'CPA', value: rec.expectedOutcome.cpaChange }
                  ].map((outcome) => (
                    <div key={outcome.label} className="text-center p-2 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-xs">{outcome.label}</p>
                      <p className={`font-medium ${
                        outcome.label === 'CPA'
                          ? outcome.value < 0 ? 'text-green-400' : outcome.value > 0 ? 'text-red-400' : 'text-gray-400'
                          : outcome.value > 0 ? 'text-green-400' : outcome.value < 0 ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {outcome.value > 0 ? '+' : ''}{outcome.value}%
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Bid Recommendations</h3>
          <p className="text-gray-400">Create campaigns to start receiving bid recommendations</p>
        </div>
      )}
    </div>
  );

  const renderOpportunities = () => (
    <div className="space-y-4">
      {/* Summary */}
      {optimizationSummary && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-5">
            <div className="flex items-center space-x-3 mb-2">
              <DollarSign className="w-8 h-8 text-green-400" />
              <div>
                <p className="text-3xl font-bold text-green-400">
                  {formatCurrency(optimizationSummary.totalPotentialSavings)}
                </p>
                <p className="text-gray-400 text-sm">Total Potential Savings</p>
              </div>
            </div>
            <p className="text-gray-400 text-xs mt-2">
              Optimize campaigns to save this amount monthly
            </p>
          </div>
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-5">
            <div className="flex items-center space-x-3 mb-2">
              <AlertCircle className="w-8 h-8 text-orange-400" />
              <div>
                <p className="text-3xl font-bold text-orange-400">
                  {optimizationSummary.campaignsNeedingAttention}
                </p>
                <p className="text-gray-400 text-sm">Campaigns Need Attention</p>
              </div>
            </div>
            <p className="text-gray-400 text-xs mt-2">
              Review these campaigns for optimization
            </p>
          </div>
        </div>
      )}

      {/* Opportunities List */}
      {optimizationSummary?.topOpportunities && optimizationSummary.topOpportunities.length > 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Top Opportunities</h3>
          <div className="space-y-3">
            {optimizationSummary.topOpportunities.map((opp, index) => (
              <motion.div
                key={opp.campaignId || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
                onClick={() => {
                  if (opp.type === 'dayparting') {
                    setActiveTab('dayparting');
                    handleSelectCampaign(opp.campaignId);
                  } else {
                    setActiveTab('bids');
                  }
                }}
              >
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-500/20">
                    <span className="text-purple-400 font-bold">{index + 1}</span>
                  </div>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    opp.type === 'dayparting' ? 'bg-purple-500/20' : 'bg-blue-500/20'
                  }`}>
                    {opp.type === 'dayparting' ? (
                      <Clock className="w-5 h-5 text-purple-400" />
                    ) : (
                      <DollarSign className="w-5 h-5 text-blue-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-white font-medium">{opp.campaignName}</p>
                    <p className="text-gray-400 text-xs capitalize">{opp.type.replace('_', ' ')} Optimization</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-green-400 font-bold text-lg">
                      {opp.type === 'dayparting' ? formatCurrency(opp.impact) : `${opp.impact.toFixed(0)}%`}
                    </p>
                    <p className="text-gray-400 text-xs">
                      {opp.type === 'dayparting' ? 'Potential Savings' : 'Bid Adjustment'}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">All Optimized</h3>
          <p className="text-gray-400">No optimization opportunities at this time</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Bid Optimization</h1>
          <p className="text-gray-400">Dayparting analysis and bid recommendations</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading.dayparting || loading.bids}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${(loading.dayparting || loading.bids) ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4 p-4 bg-red-500/20 border border-red-500/30 rounded-lg flex items-center justify-between"
          >
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-400">{error}</span>
            </div>
            <button onClick={clearError} className="text-red-400 hover:text-red-300">
              &times;
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex items-center space-x-2 mb-6 border-b border-gray-700 pb-4 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === tab.id ? 'bg-white/20' : 'bg-gray-700'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'dayparting' && renderDayparting()}
          {activeTab === 'bids' && renderBids()}
          {activeTab === 'opportunities' && renderOpportunities()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default BidOptimizationPanel;
