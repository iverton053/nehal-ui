/**
 * Predictive Analytics Algorithms
 * Local implementations for trend detection, anomaly detection, and forecasting
 */

// ============================================
// TYPES
// ============================================

export interface TrendAnalysis {
  direction: 'increasing' | 'decreasing' | 'stable';
  strength: number; // 0-1
  slope: number;
  intercept: number;
  rSquared: number; // Coefficient of determination
  seasonal_patterns: boolean;
  seasonalPeriod?: number;
}

export interface AnomalyResult {
  index: number;
  value: number;
  expectedValue: number;
  deviation: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: 'spike' | 'drop' | 'outlier';
}

export interface ForecastPoint {
  date: string;
  value: number;
  confidence: {
    low: number;
    high: number;
  };
}

export interface ForecastResult {
  predictions: number[];
  dates: string[];
  confidence_intervals: Array<{ lower: number; upper: number }>;
  trend_analysis: TrendAnalysis;
  anomalies: AnomalyResult[];
}

export interface ChurnFactors {
  factor: string;
  impact: 'positive' | 'negative' | 'neutral';
  score: number;
  weight: number;
}

export interface ChurnPredictionResult {
  probability: number;
  confidence: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  factors: ChurnFactors[];
  recommendations: string[];
  explanation: string;
}

// ============================================
// STATISTICAL UTILITIES
// ============================================

/**
 * Calculate mean of an array
 */
export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

/**
 * Calculate standard deviation
 */
export function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const squareDiffs = values.map(value => Math.pow(value - avg, 2));
  return Math.sqrt(mean(squareDiffs));
}

/**
 * Calculate variance
 */
export function variance(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  return mean(values.map(value => Math.pow(value - avg, 2)));
}

/**
 * Calculate z-score for a value
 */
export function zScore(value: number, values: number[]): number {
  const avg = mean(values);
  const std = standardDeviation(values);
  if (std === 0) return 0;
  return (value - avg) / std;
}

/**
 * Calculate percentile
 */
export function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

/**
 * Calculate IQR (Interquartile Range)
 */
export function iqr(values: number[]): { q1: number; q3: number; iqr: number } {
  const q1 = percentile(values, 25);
  const q3 = percentile(values, 75);
  return { q1, q3, iqr: q3 - q1 };
}

// ============================================
// TREND DETECTION
// ============================================

/**
 * Linear regression for trend detection
 */
export function linearRegression(values: number[]): {
  slope: number;
  intercept: number;
  rSquared: number;
} {
  const n = values.length;
  if (n < 2) return { slope: 0, intercept: values[0] || 0, rSquared: 0 };

  // x values are indices 0, 1, 2, ...
  const xMean = (n - 1) / 2;
  const yMean = mean(values);

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < n; i++) {
    numerator += (i - xMean) * (values[i] - yMean);
    denominator += Math.pow(i - xMean, 2);
  }

  const slope = denominator !== 0 ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;

  // Calculate R-squared
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const predicted = slope * i + intercept;
    ssRes += Math.pow(values[i] - predicted, 2);
    ssTot += Math.pow(values[i] - yMean, 2);
  }
  const rSquared = ssTot !== 0 ? 1 - ssRes / ssTot : 0;

  return { slope, intercept, rSquared: Math.max(0, rSquared) };
}

/**
 * Detect trend direction and strength
 */
export function detectTrend(values: number[]): TrendAnalysis {
  if (values.length < 2) {
    return {
      direction: 'stable',
      strength: 0,
      slope: 0,
      intercept: values[0] || 0,
      rSquared: 0,
      seasonal_patterns: false,
    };
  }

  const { slope, intercept, rSquared } = linearRegression(values);

  // Normalize slope relative to data range
  const dataRange = Math.max(...values) - Math.min(...values);
  const normalizedSlope = dataRange !== 0 ? slope / dataRange : 0;

  // Determine direction with threshold
  const threshold = 0.01; // 1% of range per unit
  let direction: 'increasing' | 'decreasing' | 'stable';
  if (normalizedSlope > threshold) {
    direction = 'increasing';
  } else if (normalizedSlope < -threshold) {
    direction = 'decreasing';
  } else {
    direction = 'stable';
  }

  // Strength based on R-squared and normalized slope
  const strength = Math.min(1, Math.abs(normalizedSlope) * 10 * rSquared);

  // Detect seasonality using autocorrelation
  const seasonal_patterns = detectSeasonality(values);

  return {
    direction,
    strength,
    slope,
    intercept,
    rSquared,
    seasonal_patterns: seasonal_patterns.detected,
    seasonalPeriod: seasonal_patterns.period,
  };
}

/**
 * Detect seasonal patterns using autocorrelation
 */
export function detectSeasonality(values: number[]): { detected: boolean; period?: number } {
  if (values.length < 8) return { detected: false };

  const n = values.length;
  const avg = mean(values);
  const variance = values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0);

  if (variance === 0) return { detected: false };

  // Check common periods: 7 (weekly), 12 (monthly), 4 (quarterly)
  const periods = [7, 12, 4, 3, 6].filter(p => p < n / 2);

  for (const period of periods) {
    let autocorr = 0;
    for (let i = period; i < n; i++) {
      autocorr += (values[i] - avg) * (values[i - period] - avg);
    }
    autocorr /= variance;

    // Strong autocorrelation indicates seasonality
    if (autocorr > 0.5) {
      return { detected: true, period };
    }
  }

  return { detected: false };
}

/**
 * Calculate moving average
 */
export function movingAverage(values: number[], window: number): number[] {
  if (window <= 0 || values.length === 0) return [];

  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1);
    const subset = values.slice(start, i + 1);
    result.push(mean(subset));
  }
  return result;
}

/**
 * Exponential moving average
 */
export function exponentialMovingAverage(values: number[], alpha: number = 0.3): number[] {
  if (values.length === 0) return [];

  const result: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    result.push(alpha * values[i] + (1 - alpha) * result[i - 1]);
  }
  return result;
}

// ============================================
// ANOMALY DETECTION
// ============================================

/**
 * Detect anomalies using z-score method
 */
export function detectAnomaliesZScore(
  values: number[],
  threshold: number = 2.5
): AnomalyResult[] {
  if (values.length < 3) return [];

  const anomalies: AnomalyResult[] = [];
  const avg = mean(values);
  const std = standardDeviation(values);

  if (std === 0) return [];

  for (let i = 0; i < values.length; i++) {
    const z = Math.abs((values[i] - avg) / std);
    if (z > threshold) {
      const severity = z > 4 ? 'critical' : z > 3 ? 'high' : z > 2.5 ? 'medium' : 'low';
      const type = values[i] > avg ? 'spike' : 'drop';

      anomalies.push({
        index: i,
        value: values[i],
        expectedValue: avg,
        deviation: z,
        severity,
        type,
      });
    }
  }

  return anomalies;
}

/**
 * Detect anomalies using IQR method
 */
export function detectAnomaliesIQR(values: number[]): AnomalyResult[] {
  if (values.length < 4) return [];

  const anomalies: AnomalyResult[] = [];
  const { q1, q3, iqr: iqrValue } = iqr(values);
  const lowerBound = q1 - 1.5 * iqrValue;
  const upperBound = q3 + 1.5 * iqrValue;
  const avg = mean(values);

  for (let i = 0; i < values.length; i++) {
    if (values[i] < lowerBound || values[i] > upperBound) {
      const deviation = values[i] < lowerBound
        ? (lowerBound - values[i]) / iqrValue
        : (values[i] - upperBound) / iqrValue;

      const severity = deviation > 3 ? 'critical' : deviation > 2 ? 'high' : deviation > 1 ? 'medium' : 'low';
      const type = values[i] > upperBound ? 'spike' : 'drop';

      anomalies.push({
        index: i,
        value: values[i],
        expectedValue: avg,
        deviation,
        severity,
        type,
      });
    }
  }

  return anomalies;
}

/**
 * Combined anomaly detection (uses both methods)
 */
export function detectAnomalies(values: number[]): AnomalyResult[] {
  const zScoreAnomalies = detectAnomaliesZScore(values);
  const iqrAnomalies = detectAnomaliesIQR(values);

  // Merge results, prioritizing higher severity
  const anomalyMap = new Map<number, AnomalyResult>();

  for (const anomaly of [...zScoreAnomalies, ...iqrAnomalies]) {
    const existing = anomalyMap.get(anomaly.index);
    if (!existing || severityRank(anomaly.severity) > severityRank(existing.severity)) {
      anomalyMap.set(anomaly.index, anomaly);
    }
  }

  return Array.from(anomalyMap.values()).sort((a, b) => a.index - b.index);
}

function severityRank(severity: string): number {
  const ranks: Record<string, number> = { low: 1, medium: 2, high: 3, critical: 4 };
  return ranks[severity] || 0;
}

// ============================================
// FORECASTING
// ============================================

/**
 * Simple exponential smoothing forecast
 */
export function exponentialSmoothingForecast(
  values: number[],
  periods: number,
  alpha: number = 0.3
): number[] {
  if (values.length === 0) return Array(periods).fill(0);

  const smoothed = exponentialMovingAverage(values, alpha);
  const lastValue = smoothed[smoothed.length - 1];

  // For simple exponential smoothing, forecast is just the last smoothed value
  return Array(periods).fill(lastValue);
}

/**
 * Holt's linear trend method (double exponential smoothing)
 */
export function holtLinearForecast(
  values: number[],
  periods: number,
  alpha: number = 0.3,
  beta: number = 0.1
): number[] {
  if (values.length < 2) {
    return Array(periods).fill(values[0] || 0);
  }

  // Initialize level and trend
  let level = values[0];
  let trend = values[1] - values[0];

  // Update level and trend
  for (let i = 1; i < values.length; i++) {
    const newLevel = alpha * values[i] + (1 - alpha) * (level + trend);
    const newTrend = beta * (newLevel - level) + (1 - beta) * trend;
    level = newLevel;
    trend = newTrend;
  }

  // Generate forecast
  const forecast: number[] = [];
  for (let h = 1; h <= periods; h++) {
    forecast.push(level + h * trend);
  }

  return forecast;
}

/**
 * Calculate confidence intervals for forecast
 */
export function calculateConfidenceIntervals(
  historicalValues: number[],
  forecastValues: number[],
  confidenceLevel: number = 0.95
): Array<{ lower: number; upper: number }> {
  const std = standardDeviation(historicalValues);

  // Z-score for confidence level (e.g., 1.96 for 95%)
  const zScores: Record<number, number> = {
    0.90: 1.645,
    0.95: 1.96,
    0.99: 2.576,
  };
  const z = zScores[confidenceLevel] || 1.96;

  return forecastValues.map((value, i) => {
    // Uncertainty grows with forecast horizon
    const horizonFactor = 1 + (i * 0.1);
    const margin = z * std * horizonFactor;

    return {
      lower: value - margin,
      upper: value + margin,
    };
  });
}

/**
 * Generate complete forecast with trend analysis and confidence intervals
 */
export function generateForecast(
  historicalValues: number[],
  forecastDays: number,
  startDate?: Date
): ForecastResult {
  // Determine appropriate method based on trend
  const trend = detectTrend(historicalValues);

  // Use Holt's method if there's a clear trend, otherwise simple exponential smoothing
  const predictions = trend.direction !== 'stable' && trend.rSquared > 0.5
    ? holtLinearForecast(historicalValues, forecastDays)
    : exponentialSmoothingForecast(historicalValues, forecastDays);

  // Generate dates
  const baseDate = startDate || new Date();
  const dates = predictions.map((_, i) => {
    const date = new Date(baseDate);
    date.setDate(date.getDate() + i + 1);
    return date.toISOString().split('T')[0];
  });

  // Calculate confidence intervals
  const confidence_intervals = calculateConfidenceIntervals(historicalValues, predictions);

  // Detect anomalies in historical data
  const anomalies = detectAnomalies(historicalValues);

  return {
    predictions,
    dates,
    confidence_intervals,
    trend_analysis: trend,
    anomalies,
  };
}

// ============================================
// CHURN PREDICTION
// ============================================

/**
 * Calculate churn probability based on client metrics
 */
export function predictChurn(clientData: {
  login_frequency?: number;
  feature_usage?: number;
  support_tickets?: number;
  last_activity_days?: number;
  payment_delays?: number;
  engagement_score?: number;
  satisfaction_score?: number;
  contract_duration?: number;
  [key: string]: any;
}): ChurnPredictionResult {
  const factors: ChurnFactors[] = [];
  let totalScore = 0;
  let totalWeight = 0;

  // Login frequency (higher is better, 0-1 scale expected)
  if (clientData.login_frequency !== undefined) {
    const score = 1 - Math.min(1, clientData.login_frequency);
    const weight = 0.15;
    factors.push({
      factor: 'Login Frequency',
      impact: score > 0.5 ? 'negative' : 'positive',
      score,
      weight,
    });
    totalScore += score * weight;
    totalWeight += weight;
  }

  // Feature usage (higher is better)
  if (clientData.feature_usage !== undefined) {
    const score = 1 - Math.min(1, clientData.feature_usage);
    const weight = 0.2;
    factors.push({
      factor: 'Feature Adoption',
      impact: score > 0.5 ? 'negative' : 'positive',
      score,
      weight,
    });
    totalScore += score * weight;
    totalWeight += weight;
  }

  // Support tickets (more is concerning)
  if (clientData.support_tickets !== undefined) {
    const score = Math.min(1, clientData.support_tickets / 10);
    const weight = 0.1;
    factors.push({
      factor: 'Support Volume',
      impact: score > 0.3 ? 'negative' : 'neutral',
      score,
      weight,
    });
    totalScore += score * weight;
    totalWeight += weight;
  }

  // Days since last activity (more days is bad)
  if (clientData.last_activity_days !== undefined) {
    const score = Math.min(1, clientData.last_activity_days / 30);
    const weight = 0.2;
    factors.push({
      factor: 'Inactivity Period',
      impact: score > 0.3 ? 'negative' : 'positive',
      score,
      weight,
    });
    totalScore += score * weight;
    totalWeight += weight;
  }

  // Payment delays (any delay is concerning)
  if (clientData.payment_delays !== undefined) {
    const score = Math.min(1, clientData.payment_delays * 0.3);
    const weight = 0.15;
    factors.push({
      factor: 'Payment History',
      impact: score > 0 ? 'negative' : 'positive',
      score,
      weight,
    });
    totalScore += score * weight;
    totalWeight += weight;
  }

  // Engagement score (higher is better)
  if (clientData.engagement_score !== undefined) {
    const score = 1 - Math.min(1, clientData.engagement_score);
    const weight = 0.1;
    factors.push({
      factor: 'Engagement Level',
      impact: score > 0.5 ? 'negative' : 'positive',
      score,
      weight,
    });
    totalScore += score * weight;
    totalWeight += weight;
  }

  // Satisfaction score (higher is better)
  if (clientData.satisfaction_score !== undefined) {
    const score = 1 - Math.min(1, clientData.satisfaction_score);
    const weight = 0.1;
    factors.push({
      factor: 'Satisfaction',
      impact: score > 0.5 ? 'negative' : 'positive',
      score,
      weight,
    });
    totalScore += score * weight;
    totalWeight += weight;
  }

  // Calculate final probability
  const probability = totalWeight > 0 ? totalScore / totalWeight : 0.5;

  // Determine risk level
  let riskLevel: 'low' | 'medium' | 'high' | 'critical';
  if (probability < 0.25) riskLevel = 'low';
  else if (probability < 0.5) riskLevel = 'medium';
  else if (probability < 0.75) riskLevel = 'high';
  else riskLevel = 'critical';

  // Generate recommendations
  const recommendations: string[] = [];
  const sortedFactors = factors.sort((a, b) => b.score * b.weight - a.score * a.weight);

  for (const factor of sortedFactors.slice(0, 3)) {
    if (factor.impact === 'negative') {
      recommendations.push(generateRecommendation(factor.factor, factor.score));
    }
  }

  if (recommendations.length === 0) {
    recommendations.push('Continue current engagement strategy');
  }

  // Generate explanation
  const topFactors = sortedFactors.slice(0, 3).map(f => f.factor).join(', ');
  const explanation = `Churn risk is ${riskLevel} (${Math.round(probability * 100)}%) based on analysis of ${factors.length} factors. Key contributors: ${topFactors}.`;

  // Calculate confidence based on data completeness
  const dataCompleteness = factors.length / 7; // 7 possible factors
  const confidence = 0.6 + dataCompleteness * 0.4; // 60-100% confidence

  return {
    probability,
    confidence,
    riskLevel,
    factors: sortedFactors,
    recommendations,
    explanation,
  };
}

function generateRecommendation(factor: string, score: number): string {
  const recommendations: Record<string, string> = {
    'Login Frequency': 'Schedule regular check-in calls to increase engagement',
    'Feature Adoption': 'Provide personalized onboarding for underutilized features',
    'Support Volume': 'Assign dedicated support contact to address ongoing issues',
    'Inactivity Period': 'Send re-engagement campaign with value highlights',
    'Payment History': 'Review billing terms and offer flexible payment options',
    'Engagement Level': 'Share success stories and new feature announcements',
    'Satisfaction': 'Conduct satisfaction survey and address feedback promptly',
  };

  return recommendations[factor] || `Address ${factor.toLowerCase()} concerns`;
}

// ============================================
// REVENUE FORECASTING
// ============================================

/**
 * Forecast revenue with full analysis
 */
export function forecastRevenue(
  historicalData: Array<{ date: string; revenue: number; clients?: number }>,
  forecastMonths: number = 6
): {
  forecast: Array<{
    date: string;
    predictedRevenue: number;
    confidenceInterval: { low: number; high: number };
  }>;
  totalPredictedRevenue: number;
  growthRate: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  confidenceScore: number;
  insights: string[];
} {
  const revenues = historicalData.map(d => d.revenue);

  // Generate forecast
  const result = generateForecast(revenues, forecastMonths);

  // Format forecast results
  const forecast = result.predictions.map((value, i) => ({
    date: result.dates[i],
    predictedRevenue: Math.round(value * 100) / 100,
    confidenceInterval: {
      low: Math.round(result.confidence_intervals[i].lower * 100) / 100,
      high: Math.round(result.confidence_intervals[i].upper * 100) / 100,
    },
  }));

  // Calculate total and growth
  const totalPredictedRevenue = result.predictions.reduce((sum, v) => sum + v, 0);
  const historicalTotal = revenues.reduce((sum, v) => sum + v, 0);
  const historicalMonthlyAvg = historicalTotal / revenues.length;
  const forecastedMonthlyAvg = totalPredictedRevenue / forecastMonths;
  const growthRate = historicalMonthlyAvg > 0
    ? ((forecastedMonthlyAvg - historicalMonthlyAvg) / historicalMonthlyAvg) * 100
    : 0;

  // Generate insights
  const insights: string[] = [];

  if (result.trend_analysis.direction === 'increasing') {
    insights.push(`Revenue shows an upward trend with ${Math.round(result.trend_analysis.strength * 100)}% strength`);
  } else if (result.trend_analysis.direction === 'decreasing') {
    insights.push(`Revenue is trending downward - consider intervention strategies`);
  } else {
    insights.push(`Revenue is stable with no significant trend detected`);
  }

  if (result.trend_analysis.seasonal_patterns) {
    insights.push(`Seasonal patterns detected with ${result.trend_analysis.seasonalPeriod}-period cycle`);
  }

  if (result.anomalies.length > 0) {
    insights.push(`${result.anomalies.length} anomaly(ies) detected in historical data`);
  }

  if (growthRate > 10) {
    insights.push(`Strong growth expected: ${Math.round(growthRate)}% increase in monthly average`);
  } else if (growthRate < -10) {
    insights.push(`Declining trend: ${Math.round(Math.abs(growthRate))}% decrease expected`);
  }

  return {
    forecast,
    totalPredictedRevenue: Math.round(totalPredictedRevenue * 100) / 100,
    growthRate: Math.round(growthRate * 10) / 10,
    trend: result.trend_analysis.direction,
    confidenceScore: result.trend_analysis.rSquared,
    insights,
  };
}

// ============================================
// SEO OPPORTUNITY SCORING
// ============================================

export interface SEOOpportunity {
  value: number;
  confidence: number;
  trend: 'up' | 'down' | 'stable';
  explanation: string;
  factors: Array<{ factor: string; impact: string; score: number }>;
  recommendations: string[];
}

/**
 * Analyze SEO opportunities from metrics
 */
export function analyzeSEOOpportunities(seoData: {
  domain_authority?: number;
  page_authority?: number;
  keywords?: Array<{
    keyword: string;
    search_volume: number;
    competition: number;
    current_rank?: number;
    cpc?: number;
  }>;
  backlinks?: number;
  organic_traffic?: number;
  technical_score?: number;
}): SEOOpportunity[] {
  const opportunities: SEOOpportunity[] = [];

  // Analyze keyword opportunities
  if (seoData.keywords && seoData.keywords.length > 0) {
    for (const kw of seoData.keywords) {
      // Calculate opportunity score
      const volumeScore = Math.min(1, kw.search_volume / 10000);
      const competitionScore = 1 - kw.competition;
      const rankScore = kw.current_rank
        ? (kw.current_rank <= 10 ? 0.9 : kw.current_rank <= 30 ? 0.6 : 0.3)
        : 0.5;

      const opportunityScore = (volumeScore * 0.4 + competitionScore * 0.3 + rankScore * 0.3);

      if (opportunityScore > 0.3) {
        opportunities.push({
          value: opportunityScore,
          confidence: 0.8,
          trend: kw.current_rank && kw.current_rank <= 20 ? 'up' : 'stable',
          explanation: `"${kw.keyword}" - ${kw.search_volume} monthly searches, ${Math.round(kw.competition * 100)}% competition`,
          factors: [
            { factor: 'Search Volume', impact: volumeScore > 0.5 ? 'positive' : 'neutral', score: volumeScore },
            { factor: 'Competition', impact: competitionScore > 0.5 ? 'positive' : 'negative', score: competitionScore },
            { factor: 'Current Ranking', impact: rankScore > 0.5 ? 'positive' : 'neutral', score: rankScore },
          ],
          recommendations: generateSEORecommendations(kw),
        });
      }
    }
  }

  // Domain authority opportunity
  if (seoData.domain_authority !== undefined) {
    const daScore = seoData.domain_authority / 100;
    opportunities.push({
      value: 1 - daScore, // Lower DA = higher opportunity
      confidence: 0.9,
      trend: 'up',
      explanation: `Domain Authority at ${seoData.domain_authority}/100 - room for improvement`,
      factors: [
        { factor: 'Domain Authority', impact: daScore > 0.6 ? 'positive' : 'negative', score: daScore },
      ],
      recommendations: [
        'Build high-quality backlinks from authoritative domains',
        'Create comprehensive, link-worthy content',
        'Improve internal linking structure',
      ],
    });
  }

  // Technical SEO opportunity
  if (seoData.technical_score !== undefined) {
    const techScore = seoData.technical_score / 100;
    opportunities.push({
      value: 1 - techScore,
      confidence: 0.85,
      trend: 'stable',
      explanation: `Technical SEO score at ${seoData.technical_score}/100`,
      factors: [
        { factor: 'Technical Health', impact: techScore > 0.7 ? 'positive' : 'negative', score: techScore },
      ],
      recommendations: [
        'Improve Core Web Vitals scores',
        'Ensure mobile responsiveness',
        'Optimize site speed and caching',
      ],
    });
  }

  return opportunities.sort((a, b) => b.value - a.value);
}

function generateSEORecommendations(keyword: {
  keyword: string;
  search_volume: number;
  competition: number;
  current_rank?: number;
}): string[] {
  const recommendations: string[] = [];

  if (keyword.current_rank && keyword.current_rank > 10) {
    recommendations.push(`Optimize content targeting "${keyword.keyword}"`);
  }

  if (keyword.competition > 0.7) {
    recommendations.push('Consider long-tail variations with lower competition');
  }

  if (keyword.search_volume > 1000) {
    recommendations.push('Create comprehensive pillar content around this topic');
  }

  if (recommendations.length === 0) {
    recommendations.push('Maintain current SEO strategy for this keyword');
  }

  return recommendations;
}
