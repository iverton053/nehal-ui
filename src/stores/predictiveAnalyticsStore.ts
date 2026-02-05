import { create } from 'zustand';
import { predictiveService } from '../services/predictiveService';
import { n8nService } from '../services/n8nService';
import { useCustomAuthStore } from './customAuthStore';
import { getAuthToken } from '../utils/authStorage';
import {
  generateForecast,
  predictChurn as localPredictChurn,
  analyzeSEOOpportunities as localAnalyzeSEO,
  detectTrend,
  detectAnomalies,
  type TrendAnalysis,
  type AnomalyResult,
  type ChurnPredictionResult,
  type SEOOpportunity,
} from '../utils/predictiveAlgorithms';

// Type definitions
export interface PredictionResult {
  probability: number;
  confidence: number;
  value: number;
  factors: Array<{ factor: string; impact: string; score: number }>;
  recommendations: string[];
  explanation?: string;
  trend?: 'up' | 'down' | 'stable';
}

export interface TimeSeriesPrediction {
  predictions: number[];
  dates: string[];
  confidence_intervals: Array<{ lower: number; upper: number }>;
  trend_analysis: TrendAnalysis;
  anomalies: AnomalyResult[];
  trend: string;
  confidence: number;
}

export interface CampaignForecastState {
  campaignId: string;
  campaignName: string;
  platform: string;
  summary: {
    totalSpend: { predicted: number; range: { low: number; high: number } };
    totalConversions: { predicted: number; range: { low: number; high: number } };
    totalRevenue: { predicted: number; range: { low: number; high: number } };
    predictedCPA: number;
    predictedROAS: number;
  };
  confidence: number;
}

export interface CompetitorAnalysisState {
  username: string;
  platform: string;
  analysis: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
    contentStrategy: string[];
    competitivePosition: string;
  } | null;
}

export interface PredictiveAnalyticsState {
  // Predictions
  churnPredictions: Record<string, PredictionResult>;
  revenueForecast: TimeSeriesPrediction | null;
  seoOpportunities: PredictionResult[];
  performanceTrends: any;
  competitorAnalysis: CompetitorAnalysisState | null;

  // Campaign Forecasts
  campaignForecasts: CampaignForecastState[];
  forecastSummary: {
    totalPredictedSpend: number;
    totalPredictedRevenue: number;
    averageROAS: number;
    campaignsAnalyzed: number;
  } | null;

  // Real data from backend
  clients: Array<{
    id: string;
    name: string;
    company: string;
    metrics: any;
  }>;
  campaigns: any[];
  revenueHistory: Array<{ date: string; revenue: number; clients: number }>;

  // AI Insights
  insights: {
    general: string;
    churn: string;
    revenue: string;
    seo: string;
    recommendations: string[];
  };

  // Natural Language Interface
  chatHistory: Array<{
    query: string;
    response: string;
    timestamp: Date;
  }>;

  // Loading states
  loading: {
    churn: boolean;
    revenue: boolean;
    seo: boolean;
    trends: boolean;
    insights: boolean;
    chat: boolean;
    campaigns: boolean;
    competitor: boolean;
    clients: boolean;
  };

  // Error handling
  errors: {
    churn: string | null;
    revenue: string | null;
    seo: string | null;
    trends: string | null;
    insights: string | null;
  };

  // Settings
  settings: {
    autoRefresh: boolean;
    refreshInterval: number; // minutes
    confidenceThreshold: number;
    predictionHorizon: number; // months
    enableAIInsights: boolean;
  };

  // Actions
  predictChurn: (clientId: string, metrics: any) => Promise<void>;
  forecastRevenue: (historicalData: number[], months?: number) => Promise<void>;
  analyzeSEOOpportunities: (seoData: any) => Promise<void>;
  analyzePerformanceTrends: (performanceData: any[]) => Promise<void>;
  analyzeCompetitors: (competitorData: any) => Promise<void>;
  
  // AI Insights Actions
  generateInsights: () => Promise<void>;
  processNaturalLanguageQuery: (query: string) => Promise<void>;
  
  // Utility Actions
  refreshAllPredictions: () => Promise<void>;
  clearErrors: () => void;
  updateSettings: (newSettings: Partial<PredictiveAnalyticsState['settings']>) => void;
}

export const usePredictiveAnalyticsStore = create<PredictiveAnalyticsState>((set, get) => ({
  // Initial State
  churnPredictions: {},
  revenueForecast: null,
  seoOpportunities: [],
  performanceTrends: null,
  competitorAnalysis: null,

  // Campaign Forecasts
  campaignForecasts: [],
  forecastSummary: null,

  // Real data
  clients: [],
  campaigns: [],
  revenueHistory: [],

  insights: {
    general: '',
    churn: '',
    revenue: '',
    seo: '',
    recommendations: []
  },

  chatHistory: [],

  loading: {
    churn: false,
    revenue: false,
    seo: false,
    trends: false,
    insights: false,
    chat: false,
    campaigns: false,
    competitor: false,
    clients: false
  },

  errors: {
    churn: null,
    revenue: null,
    seo: null,
    trends: null,
    insights: null
  },

  settings: {
    autoRefresh: false, // Disable auto-refresh by default to prevent performance issues
    refreshInterval: 60, // 60 minutes - increased interval
    confidenceThreshold: 0.7,
    predictionHorizon: 6, // 6 months
    enableAIInsights: true
  },

  // Actions
  predictChurn: async (clientId: string, metrics: any) => {
    set(state => ({
      loading: { ...state.loading, churn: true },
      errors: { ...state.errors, churn: null }
    }));

    try {
      const user = useCustomAuthStore.getState().user;
      let prediction: PredictionResult;
      let explanation: string;

      // Try API first, fallback to local algorithm
      try {
        if (user?.id) {
          const result = await predictiveService.predictChurn({
            userId: user.id,
            clientId,
            clientData: metrics,
          });

          prediction = {
            probability: result.churnProbability,
            confidence: result.confidenceScore,
            value: result.churnProbability,
            factors: result.keyFactors,
            recommendations: result.recommendations,
            explanation: result.explanation,
          };
          explanation = result.explanation;
        } else {
          throw new Error('Using local algorithm');
        }
      } catch {
        // Use local algorithm as fallback
        console.log('Using local churn prediction algorithm');
        const localResult = localPredictChurn(metrics);

        prediction = {
          probability: localResult.probability,
          confidence: localResult.confidence,
          value: localResult.probability,
          factors: localResult.factors.map(f => ({
            factor: f.factor,
            impact: f.impact,
            score: f.score,
          })),
          recommendations: localResult.recommendations,
          explanation: localResult.explanation,
        };
        explanation = localResult.explanation;
      }

      set(state => ({
        churnPredictions: {
          ...state.churnPredictions,
          [clientId]: prediction
        },
        loading: { ...state.loading, churn: false },
        insights: {
          ...state.insights,
          churn: explanation,
        }
      }));
    } catch (error: any) {
      console.error('Churn prediction error:', error);
      set(state => ({
        loading: { ...state.loading, churn: false },
        errors: { ...state.errors, churn: error.message || 'Failed to predict churn risk' }
      }));
    }
  },

  forecastRevenue: async (historicalData: number[], months = 6) => {
    set(state => ({
      loading: { ...state.loading, revenue: true },
      errors: { ...state.errors, revenue: null }
    }));

    try {
      const user = useCustomAuthStore.getState().user;
      let forecast: TimeSeriesPrediction;
      let insightText: string;

      // Try API first, fallback to local algorithm
      try {
        if (user?.id) {
          // Transform historical data to expected format
          const formattedData = historicalData.map((revenue, index) => ({
            date: new Date(Date.now() - (historicalData.length - index) * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            revenue,
            clients: 0,
            campaigns: 0,
          }));

          const result = await predictiveService.forecastRevenue({
            userId: user.id,
            historicalData: formattedData,
            forecastDays: months * 30,
            includeSeasonality: true,
          });

          forecast = {
            predictions: result.forecast.map(f => f.predictedRevenue),
            dates: result.forecast.map(f => f.date),
            confidence_intervals: result.forecast.map(f => ({
              lower: f.confidenceInterval.low,
              upper: f.confidenceInterval.high,
            })),
            trend_analysis: {
              direction: result.trend,
              strength: result.confidenceScore,
              slope: 0,
              intercept: 0,
              rSquared: result.confidenceScore,
              seasonal_patterns: false,
            },
            anomalies: [],
            trend: result.trend,
            confidence: result.confidenceScore,
          };
          insightText = result.insights.join('. ');
        } else {
          throw new Error('Using local algorithm');
        }
      } catch {
        // Use local algorithm as fallback
        console.log('Using local revenue forecast algorithm');
        const localResult = generateForecast(historicalData, months);

        forecast = {
          predictions: localResult.predictions,
          dates: localResult.dates,
          confidence_intervals: localResult.confidence_intervals,
          trend_analysis: localResult.trend_analysis,
          anomalies: localResult.anomalies,
          trend: localResult.trend_analysis.direction,
          confidence: localResult.trend_analysis.rSquared,
        };

        // Generate insight text from local analysis
        const trendDir = localResult.trend_analysis.direction;
        const strength = Math.round(localResult.trend_analysis.strength * 100);
        insightText = `Revenue is ${trendDir} with ${strength}% trend strength. `;
        if (localResult.trend_analysis.seasonal_patterns) {
          insightText += `Seasonal patterns detected. `;
        }
        if (localResult.anomalies.length > 0) {
          insightText += `${localResult.anomalies.length} anomalies found in historical data.`;
        }
      }

      set(state => ({
        revenueForecast: forecast,
        loading: { ...state.loading, revenue: false },
        insights: {
          ...state.insights,
          revenue: insightText,
        }
      }));
    } catch (error: any) {
      console.error('Revenue forecast error:', error);
      set(state => ({
        loading: { ...state.loading, revenue: false },
        errors: { ...state.errors, revenue: error.message || 'Failed to forecast revenue' }
      }));
    }
  },

  analyzeSEOOpportunities: async (seoData: any) => {
    set(state => ({
      loading: { ...state.loading, seo: true },
      errors: { ...state.errors, seo: null }
    }));

    try {
      let opportunities: PredictionResult[] = [];
      let insightText = '';

      // Try n8n performance analytics first if URL provided
      if (seoData.url) {
        try {
          const result = await n8nService.runPerformanceAnalytics(seoData.url);

          if (result.success && result.data) {
            opportunities = [
              {
                probability: result.data.mobile_performance.seo_score / 100,
                confidence: 0.9,
                value: result.data.mobile_performance.seo_score / 100,
                factors: [
                  { factor: 'Mobile SEO Score', impact: 'positive', score: result.data.mobile_performance.seo_score / 100 },
                  { factor: 'Desktop SEO Score', impact: 'positive', score: result.data.desktop_performance.seo_score / 100 },
                ],
                recommendations: [
                  `Improve mobile performance (${result.data.mobile_performance.performance_score}/100)`,
                  `Optimize loading time (LCP: ${result.data.mobile_performance.largest_contentful_paint}ms)`,
                ],
                explanation: `Analysis of ${seoData.url}`,
                trend: 'up',
              }
            ];
            insightText = `SEO Score: Mobile ${result.data.mobile_performance.seo_score}/100, Desktop ${result.data.desktop_performance.seo_score}/100`;
          } else {
            throw new Error('n8n analysis failed, using local');
          }
        } catch {
          console.log('Using local SEO analysis');
        }
      }

      // Use local algorithm if no opportunities from n8n
      if (opportunities.length === 0 && (seoData.keywords || seoData.domain_authority !== undefined)) {
        const localOpportunities = localAnalyzeSEO(seoData);

        opportunities = localOpportunities.map(opp => ({
          probability: opp.value,
          confidence: opp.confidence,
          value: opp.value,
          factors: opp.factors,
          recommendations: opp.recommendations,
          explanation: opp.explanation,
          trend: opp.trend,
        }));

        if (localOpportunities.length > 0) {
          insightText = `Found ${localOpportunities.length} SEO opportunities. Top opportunity: ${localOpportunities[0].explanation}`;
        } else {
          insightText = 'No significant SEO opportunities identified. Consider providing more data.';
        }
      }

      // Fallback if no data provided
      if (opportunities.length === 0) {
        // Generate sample opportunities based on common scenarios
        opportunities = [
          {
            probability: 0.7,
            confidence: 0.6,
            value: 0.7,
            factors: [
              { factor: 'Content Quality', impact: 'positive', score: 0.7 },
              { factor: 'Technical SEO', impact: 'neutral', score: 0.5 },
            ],
            recommendations: [
              'Provide URL or keyword data for detailed analysis',
              'Consider adding domain_authority, keywords, or technical_score',
            ],
            explanation: 'Generic SEO opportunity assessment',
            trend: 'stable',
          }
        ];
        insightText = 'Provide URL, keywords, or domain metrics for detailed SEO analysis';
      }

      set(state => ({
        seoOpportunities: opportunities,
        loading: { ...state.loading, seo: false },
        insights: {
          ...state.insights,
          seo: insightText,
        }
      }));
    } catch (error: any) {
      console.error('SEO analysis error:', error);
      set(state => ({
        loading: { ...state.loading, seo: false },
        errors: { ...state.errors, seo: error.message || 'Failed to analyze SEO opportunities' }
      }));
    }
  },

  analyzePerformanceTrends: async (performanceData: any[]) => {
    set(state => ({
      loading: { ...state.loading, trends: true },
      errors: { ...state.errors, trends: null }
    }));

    try {
      // Extract numeric values from performance data
      const values = performanceData.map(d =>
        typeof d === 'number' ? d : (d.value || d.performance || d.score || 0)
      );

      // Use local trend detection algorithm
      const trendAnalysis = detectTrend(values);
      const anomalies = detectAnomalies(values);

      // Generate insights
      const insights: string[] = [];

      if (trendAnalysis.direction === 'increasing') {
        insights.push(`Performance shows an upward trend with ${Math.round(trendAnalysis.strength * 100)}% confidence`);
      } else if (trendAnalysis.direction === 'decreasing') {
        insights.push(`Performance is declining - investigation recommended`);
      } else {
        insights.push(`Performance is stable with no significant changes`);
      }

      if (trendAnalysis.seasonal_patterns) {
        insights.push(`Seasonal patterns detected with ${trendAnalysis.seasonalPeriod}-period cycle`);
      }

      if (anomalies.length > 0) {
        const criticalAnomalies = anomalies.filter(a => a.severity === 'critical' || a.severity === 'high');
        if (criticalAnomalies.length > 0) {
          insights.push(`${criticalAnomalies.length} significant anomalies detected that require attention`);
        }
      }

      if (trendAnalysis.rSquared > 0.7) {
        insights.push(`Strong predictable pattern (R² = ${Math.round(trendAnalysis.rSquared * 100)}%)`);
      }

      const trends = {
        data: performanceData,
        trend: trendAnalysis.direction,
        trend_analysis: trendAnalysis,
        anomalies,
        insights,
      };

      set(state => ({
        performanceTrends: trends,
        loading: { ...state.loading, trends: false }
      }));
    } catch (error) {
      console.error('Performance trends error:', error);
      set(state => ({
        loading: { ...state.loading, trends: false },
        errors: { ...state.errors, trends: 'Failed to analyze performance trends' }
      }));
    }
  },

  analyzeCompetitors: async (competitorData: any) => {
    try {
      // TODO: Implement competitor analysis via predictive API
      // For now, store the raw data
      const analysis = {
        data: competitorData,
        insights: ['Competitor analysis will be available after API configuration']
      };
      set(state => ({ competitorAnalysis: analysis }));
    } catch (error) {
      console.error('Competitor analysis error:', error);
    }
  },

  generateInsights: async () => {
    const state = get();
    if (!state.settings.enableAIInsights) return;

    set(state => ({
      loading: { ...state.loading, insights: true }
    }));

    try {
      const user = useCustomAuthStore.getState().user;
      let generalInsight = '';
      let recommendations: string[] = [];

      const allData = {
        churn: state.churnPredictions,
        revenue: state.revenueForecast,
        seo: state.seoOpportunities,
        trends: state.performanceTrends,
        competitors: state.competitorAnalysis
      };

      // Try API first
      try {
        if (user?.id) {
          const result = await predictiveService.getInsights({
            userId: user.id,
            query: 'Provide comprehensive business analysis based on all available data',
            context: { currentMetrics: allData }
          });
          generalInsight = result.answer;
          recommendations = result.recommendations;
        } else {
          throw new Error('Using local insights');
        }
      } catch {
        // Generate local insights based on available data
        console.log('Using local insight generation');

        const insightParts: string[] = [];

        // Analyze churn predictions
        const churnValues = Object.values(state.churnPredictions);
        if (churnValues.length > 0) {
          const avgChurn = churnValues.reduce((sum, p) => sum + p.value, 0) / churnValues.length;
          if (avgChurn > 0.5) {
            insightParts.push(`High churn risk detected (${Math.round(avgChurn * 100)}% average).`);
            recommendations.push('Implement retention strategies for high-risk clients');
            recommendations.push('Schedule proactive check-in calls with at-risk accounts');
          } else if (avgChurn > 0.3) {
            insightParts.push(`Moderate churn risk (${Math.round(avgChurn * 100)}% average).`);
            recommendations.push('Monitor engagement metrics closely');
          } else {
            insightParts.push('Client retention looks healthy with low churn risk.');
          }
        }

        // Analyze revenue forecast
        if (state.revenueForecast) {
          const trend = state.revenueForecast.trend_analysis;
          if (trend.direction === 'increasing') {
            insightParts.push(`Revenue is trending upward with ${Math.round(trend.strength * 100)}% strength.`);
            recommendations.push('Consider expanding capacity to handle growth');
          } else if (trend.direction === 'decreasing') {
            insightParts.push('Revenue is declining - action needed.');
            recommendations.push('Review pricing strategy and client acquisition efforts');
            recommendations.push('Identify and address causes of revenue decline');
          } else {
            insightParts.push('Revenue is stable with predictable patterns.');
          }
        }

        // Analyze SEO opportunities
        if (state.seoOpportunities.length > 0) {
          const topOpp = state.seoOpportunities[0];
          if (topOpp.value > 0.7) {
            insightParts.push('Strong SEO opportunities available for growth.');
            recommendations.push(...topOpp.recommendations.slice(0, 2));
          }
        }

        // Analyze performance trends
        if (state.performanceTrends?.anomalies?.length > 0) {
          insightParts.push(`${state.performanceTrends.anomalies.length} performance anomalies detected.`);
          recommendations.push('Investigate performance anomalies to prevent issues');
        }

        generalInsight = insightParts.length > 0
          ? insightParts.join(' ')
          : 'Generating insights... Please ensure predictions are complete for comprehensive analysis.';

        if (recommendations.length === 0) {
          recommendations.push('Continue monitoring key metrics');
          recommendations.push('Run predictions regularly for up-to-date insights');
        }
      }

      set(state => ({
        insights: {
          ...state.insights,
          general: generalInsight,
          recommendations
        },
        loading: { ...state.loading, insights: false }
      }));
    } catch (error) {
      console.error('Insights generation error:', error);
      set(state => ({
        loading: { ...state.loading, insights: false }
      }));
    }
  },

  processNaturalLanguageQuery: async (query: string) => {
    set(state => ({
      loading: { ...state.loading, chat: true }
    }));

    try {
      const user = useCustomAuthStore.getState().user;
      const currentState = get();
      let response = '';

      const contextData = {
        currentMetrics: {
          churn: currentState.churnPredictions,
          revenue: currentState.revenueForecast,
          seo: currentState.seoOpportunities,
          trends: currentState.performanceTrends,
        },
      };

      // Try API first
      try {
        if (user?.id) {
          const result = await predictiveService.getInsights({
            userId: user.id,
            query,
            context: contextData,
          });

          response = `${result.answer}\n\n**Key Insights:**\n${result.insights.map(i => `• ${i}`).join('\n')}\n\n**Recommendations:**\n${result.recommendations.map(r => `• ${r}`).join('\n')}`;
        } else {
          throw new Error('Using local');
        }
      } catch {
        // Generate local response based on query keywords
        console.log('Using local query processing');
        const lowerQuery = query.toLowerCase();

        if (lowerQuery.includes('churn') || lowerQuery.includes('risk') || lowerQuery.includes('retention')) {
          const churnValues = Object.values(currentState.churnPredictions);
          if (churnValues.length > 0) {
            const avgChurn = churnValues.reduce((sum, p) => sum + p.value, 0) / churnValues.length;
            const highRiskCount = churnValues.filter(p => p.value > 0.5).length;
            response = `**Churn Analysis:**\n\nAverage churn risk: ${Math.round(avgChurn * 100)}%\nHigh-risk clients: ${highRiskCount} out of ${churnValues.length}\n\n`;

            if (highRiskCount > 0) {
              response += '**Recommendations:**\n• Focus retention efforts on high-risk accounts\n• Schedule proactive check-in calls\n• Review engagement patterns for early warning signs';
            } else {
              response += '**Good News:** No clients currently at high churn risk. Continue monitoring engagement metrics.';
            }
          } else {
            response = 'No churn predictions available yet. Please run a churn analysis first.';
          }
        } else if (lowerQuery.includes('revenue') || lowerQuery.includes('forecast') || lowerQuery.includes('financial')) {
          if (currentState.revenueForecast) {
            const forecast = currentState.revenueForecast;
            const trend = forecast.trend_analysis;
            response = `**Revenue Forecast:**\n\nTrend: ${trend.direction}\nStrength: ${Math.round(trend.strength * 100)}%\nConfidence: ${Math.round(forecast.confidence * 100)}%\n\n`;

            if (trend.direction === 'increasing') {
              response += '**Outlook:** Positive revenue growth expected. Consider scaling operations.';
            } else if (trend.direction === 'decreasing') {
              response += '**Warning:** Revenue decline detected. Review sales pipeline and client acquisition.';
            } else {
              response += '**Outlook:** Stable revenue pattern. Focus on growth initiatives.';
            }
          } else {
            response = 'No revenue forecast available yet. Please run a revenue analysis first.';
          }
        } else if (lowerQuery.includes('seo') || lowerQuery.includes('search') || lowerQuery.includes('keyword')) {
          if (currentState.seoOpportunities.length > 0) {
            const topOpps = currentState.seoOpportunities.slice(0, 3);
            response = `**SEO Opportunities:**\n\nFound ${currentState.seoOpportunities.length} opportunities:\n`;
            topOpps.forEach((opp, i) => {
              response += `\n${i + 1}. Score: ${Math.round(opp.value * 100)}% - ${opp.explanation || 'Optimization opportunity'}`;
            });
            response += '\n\n**Recommendations:**\n' + topOpps[0].recommendations.slice(0, 2).map(r => `• ${r}`).join('\n');
          } else {
            response = 'No SEO opportunities analyzed yet. Provide URL or keyword data for analysis.';
          }
        } else if (lowerQuery.includes('trend') || lowerQuery.includes('performance') || lowerQuery.includes('pattern')) {
          if (currentState.performanceTrends) {
            const trends = currentState.performanceTrends;
            response = `**Performance Trends:**\n\nDirection: ${trends.trend}\n`;
            if (trends.insights && trends.insights.length > 0) {
              response += '\n**Insights:**\n' + trends.insights.map(i => `• ${i}`).join('\n');
            }
            if (trends.anomalies && trends.anomalies.length > 0) {
              response += `\n\n**Anomalies Detected:** ${trends.anomalies.length}\nReview unusual patterns for potential issues.`;
            }
          } else {
            response = 'No performance trends available. Run performance analysis first.';
          }
        } else {
          // General response
          response = `I can help you with:\n\n• **Churn analysis** - "What's my churn risk?"\n• **Revenue forecasts** - "Show revenue trends"\n• **SEO opportunities** - "Analyze SEO performance"\n• **Performance trends** - "What patterns do you see?"\n\nTry asking about any of these topics!`;
        }
      }

      set(state => ({
        chatHistory: [
          ...state.chatHistory,
          {
            query,
            response,
            timestamp: new Date()
          }
        ],
        loading: { ...state.loading, chat: false }
      }));
    } catch (error: any) {
      console.error('Natural language query error:', error);
      set(state => ({
        chatHistory: [
          ...state.chatHistory,
          {
            query,
            response: `Sorry, I couldn't process your query. Please try asking about churn, revenue, SEO, or performance trends.`,
            timestamp: new Date()
          }
        ],
        loading: { ...state.loading, chat: false }
      }));
    }
  },

  refreshAllPredictions: async () => {
    const actions = get();
    const state = get();

    // Prevent multiple simultaneous refreshes
    if (Object.values(state.loading).some(Boolean)) {
      console.log('Refresh already in progress, skipping...');
      return;
    }

    try {
      const user = useCustomAuthStore.getState().user;
      if (!user?.id) {
        console.warn('No user logged in, using sample data');
        // Fallback to sample data if no user
        await actions.predictChurn('sample-client', {
          login_frequency: 0.8,
          feature_usage: 0.7,
          support_tickets: 2,
          last_activity_days: 5,
          payment_delays: 0,
          engagement_score: 0.75,
          satisfaction_score: 0.8,
          contract_duration: 12
        });
        return;
      }

      // Set loading for clients
      set(state => ({ loading: { ...state.loading, clients: true } }));

      // Step 1: Fetch real clients from backend
      console.log('Fetching clients from database...');
      let clients: any[] = [];
      try {
        const clientsResponse = await fetch(`/api/predictive/clients?userId=${user.id}`, {
          headers: {
            'Authorization': `Bearer ${getAuthToken() || ''}`,
            'Content-Type': 'application/json'
          }
        });
        const clientsData = await clientsResponse.json();
        if (clientsData.success && clientsData.data) {
          clients = clientsData.data;
          set({ clients });
        }
      } catch (error) {
        console.warn('Failed to fetch clients:', error);
      }

      set(state => ({ loading: { ...state.loading, clients: false } }));

      // Step 2: Run churn prediction for each real client
      console.log(`Starting churn prediction for ${clients.length} clients...`);
      for (const client of clients.slice(0, 5)) { // Limit to 5 clients to avoid overload
        const metrics = {
          login_frequency: Math.max(0, 1 - (client.metrics.lastActivityDays / 30)),
          feature_usage: Math.min(1, client.metrics.servicesCount / 5),
          support_tickets: 0, // Not tracked yet
          last_activity_days: client.metrics.lastActivityDays,
          payment_delays: 0,
          engagement_score: client.metrics.engagementRate || 0.5,
          satisfaction_score: 0.7, // Default
          contract_duration: Math.floor(client.metrics.accountAge / 30)
        };
        await actions.predictChurn(client.name || client.company, metrics);
      }

      // Step 3: Fetch revenue history and forecast
      console.log('Fetching revenue history...');
      try {
        const revenueResponse = await fetch(`/api/predictive/revenue-history?userId=${user.id}&months=12`, {
          headers: {
            'Authorization': `Bearer ${getAuthToken() || ''}`,
            'Content-Type': 'application/json'
          }
        });
        const revenueData = await revenueResponse.json();
        if (revenueData.success && revenueData.data) {
          set({ revenueHistory: revenueData.data });
          const revenueValues = revenueData.data.map((r: any) => r.revenue);
          if (revenueValues.length > 0 && revenueValues.some((v: number) => v > 0)) {
            await actions.forecastRevenue(revenueValues);
          }
        }
      } catch (error) {
        console.warn('Failed to fetch revenue history:', error);
      }

      // Step 4: Fetch campaigns and generate forecasts
      console.log('Fetching campaigns...');
      set(state => ({ loading: { ...state.loading, campaigns: true } }));
      try {
        const campaignsResponse = await fetch(`/api/predictive/campaigns?userId=${user.id}`, {
          headers: {
            'Authorization': `Bearer ${getAuthToken() || ''}`,
            'Content-Type': 'application/json'
          }
        });
        const campaignsData = await campaignsResponse.json();
        if (campaignsData.success && campaignsData.data) {
          set({ campaigns: campaignsData.data });

          // Get forecast summary
          const summaryResponse = await fetch(`/api/predictive/forecast-summary?userId=${user.id}`, {
            headers: {
              'Authorization': `Bearer ${getAuthToken() || ''}`,
              'Content-Type': 'application/json'
            }
          });
          const summaryData = await summaryResponse.json();
          if (summaryData.success && summaryData.data) {
            set({ forecastSummary: summaryData.data });
          }
        }
      } catch (error) {
        console.warn('Failed to fetch campaigns:', error);
      }
      set(state => ({ loading: { ...state.loading, campaigns: false } }));

      // Step 5: SEO analysis with real client data
      console.log('Starting SEO analysis...');
      const firstClientWithWebsite = clients.find(c => c.website);
      if (firstClientWithWebsite) {
        await actions.analyzeSEOOpportunities({
          url: firstClientWithWebsite.website,
          domain_authority: 50,
          keywords: []
        });
      } else {
        // Use default SEO data
        await actions.analyzeSEOOpportunities({
          keywords: [{ keyword: 'digital marketing', search_volume: 8100, competition: 0.8, current_rank: 15, cpc: 2.50 }],
          domain_authority: 65,
          page_authority: 58
        });
      }

      // Step 6: Generate comprehensive insights
      console.log('Generating insights...');
      const insightsPromise = actions.generateInsights();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Insights generation timeout')), 15000)
      );

      try {
        await Promise.race([insightsPromise, timeoutPromise]);
      } catch (error) {
        console.warn('Insights generation failed or timed out:', error);
      }

      console.log('Predictions refresh completed with real data');
    } catch (error) {
      console.error('Failed to refresh predictions:', error);
      // Clear loading states on error
      set(state => ({
        loading: {
          churn: false,
          revenue: false,
          seo: false,
          trends: false,
          insights: false,
          chat: false,
          campaigns: false,
          competitor: false,
          clients: false
        }
      }));
    }
  },

  clearErrors: () => {
    set(state => ({
      errors: {
        churn: null,
        revenue: null,
        seo: null,
        trends: null,
        insights: null
      }
    }));
  },

  updateSettings: (newSettings: Partial<PredictiveAnalyticsState['settings']>) => {
    set(state => ({
      settings: { ...state.settings, ...newSettings }
    }));
  }
}));

// Auto-refresh functionality with proper cleanup
let refreshInterval: ReturnType<typeof setInterval> | null = null;

export const startAutoRefresh = () => {
  // Always clear existing interval first to prevent duplicates
  stopAutoRefresh();

  const store = usePredictiveAnalyticsStore.getState();

  if (store.settings.autoRefresh) {
    refreshInterval = setInterval(() => {
      store.refreshAllPredictions();
    }, store.settings.refreshInterval * 60 * 1000);
  }
};

export const stopAutoRefresh = () => {
  if (refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
  }
};

// Cleanup function for app unmount
export const cleanupPredictiveAnalyticsStore = () => {
  // Stop any running auto-refresh
  stopAutoRefresh();

  // Reset store state
  usePredictiveAnalyticsStore.setState({
    churnPredictions: {},
    revenueForecast: null,
    seoOpportunities: [],
    performanceTrends: null,
    competitorAnalysis: null,
    campaignForecasts: [],
    forecastSummary: null,
    clients: [],
    campaigns: [],
    revenueHistory: [],
    insights: {
      general: '',
      churn: '',
      revenue: '',
      seo: '',
      recommendations: []
    },
    chatHistory: [],
    loading: {
      churn: false,
      revenue: false,
      seo: false,
      trends: false,
      insights: false,
      chat: false,
      campaigns: false,
      competitor: false,
      clients: false
    },
    errors: {
      churn: null,
      revenue: null,
      seo: null,
      trends: null,
      insights: null
    }
  });
};