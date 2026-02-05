/**
 * Profitability Intelligence Types
 *
 * Frontend types for the profitability & cost intelligence layer.
 * These types mirror the backend service interfaces but are optimized
 * for frontend consumption and UI rendering.
 *
 * Created: January 2026
 */

/**
 * Client profitability status based on margin thresholds
 */
export type ProfitabilityStatus = 'healthy' | 'warning' | 'critical' | 'loss';

/**
 * Trend direction indicator
 */
export type TrendDirection = 'improving' | 'stable' | 'declining';

/**
 * Cost trend indicator
 */
export type CostTrend = 'up' | 'down' | 'stable';

/**
 * Alert severity levels
 */
export type AlertSeverity = 'info' | 'warning' | 'critical';

/**
 * Alert types for profitability issues
 */
export type AlertType = 'margin_decline' | 'cost_spike' | 'revenue_drop' | 'high_usage' | 'at_loss';

/**
 * Revenue breakdown for a client
 */
export interface ClientRevenue {
  total: number;
  monthlyRetainer: number;
  payments: number;
  subscriptions: number;
}

/**
 * Cost breakdown by category (auto-derived from usage data)
 */
export interface ClientCosts {
  total: number;
  ai: number;
  email: number;
  storage: number;
  workflows: number;
  seo: number;
  leadEnrichment: number;
  other: number;
}

/**
 * Trend comparison data
 */
export interface ProfitabilityTrend {
  revenueChange: number;
  costChange: number;
  marginChange: number;
  direction: TrendDirection;
}

/**
 * Usage summary for display
 */
export interface UsageSummary {
  aiCreditsUsed: number;
  emailsSent: number;
  workflowRuns: number;
}

/**
 * Full client profitability data
 */
export interface ClientProfitability {
  clientId: string;
  clientName: string;
  companyName: string;
  status: 'active' | 'paused' | 'churned';

  revenue: ClientRevenue;
  costs: ClientCosts;

  profit: number;
  margin: number;
  profitabilityStatus: ProfitabilityStatus;

  trend: ProfitabilityTrend;
  usageSummary: UsageSummary;
}

/**
 * Cost breakdown category for charts/displays
 */
export interface CostBreakdownCategory {
  category: string;
  amount: number;
  percentage: number;
  trend: CostTrend;
}

/**
 * Profitability alert
 */
export interface ProfitabilityAlert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  clientId?: string;
  clientName?: string;
  metric?: string;
  value?: number;
  threshold?: number;
  createdAt: string;
}

/**
 * Agency-wide profitability summary
 */
export interface AgencyProfitabilitySummary {
  period: {
    start: string;
    end: string;
    label: string;
  };

  totals: {
    revenue: number;
    costs: number;
    profit: number;
    margin: number;
  };

  clientCount: {
    total: number;
    profitable: number;
    breakEven: number;
    atLoss: number;
  };

  topProfitable: ClientProfitability[];
  needsAttention: ClientProfitability[];

  costBreakdown: CostBreakdownCategory[];

  previousPeriod: {
    revenue: number;
    costs: number;
    profit: number;
    margin: number;
  };

  alerts: ProfitabilityAlert[];
}

/**
 * Feature cost analysis
 */
export interface FeatureCostAnalysis {
  feature: string;
  displayName: string;
  totalCost: number;
  usageCount: number;
  avgCostPerUse: number;
  topClients: {
    clientId: string;
    clientName: string;
    cost: number;
    usage: number;
  }[];
  trend: {
    current: number;
    previous: number;
    change: number;
    direction: CostTrend;
  };
}

/**
 * Monthly profitability trend data
 */
export interface MonthlyProfitabilityTrend {
  month: string;
  revenue: number;
  costs: number;
  profit: number;
  margin: number;
}

/**
 * Profitability trends response
 */
export interface ProfitabilityTrendsData {
  monthly: MonthlyProfitabilityTrend[];
  summary: {
    direction: TrendDirection;
    averageMargin: number;
    totalRevenue: number;
    totalCosts: number;
  };
}

/**
 * Quick insights for dashboard widgets
 */
export interface ProfitabilityInsights {
  overallMargin: number;
  totalRevenue: number;
  totalCosts: number;
  profit: number;

  profitableClients: number;
  clientsAtRisk: number;
  totalClients: number;

  marginChange: number;
  trend: TrendDirection;

  topConcern: {
    clientName: string;
    margin: number;
    status: ProfitabilityStatus;
  } | null;

  alertCount: number;

  topCostCategory: string;
  topCostAmount: number;
}

/**
 * Cost rates configuration
 */
export interface CostRates {
  aiCredit: number;
  emailSent: number;
  storageGBMonth: number;
  workflowExecution: number;
  seoAudit: number;
  leadEnrichment: number;
  socialPost: number;
  landingPageView: number;
}

/**
 * Client profitability list response
 */
export interface ClientProfitabilityListResponse {
  clients: ClientProfitability[];
  summary: {
    totalClients: number;
    profitable: number;
    atLoss: number;
    totalRevenue: number;
    totalCosts: number;
    totalProfit: number;
    averageMargin: number;
  };
  period: {
    start: string;
    end: string;
  };
}

/**
 * Feature cost analysis response
 */
export interface FeatureCostAnalysisResponse {
  features: FeatureCostAnalysis[];
  totals: {
    cost: number;
    usage: number;
  };
  period: {
    start: string;
    end: string;
  };
}

/**
 * Alerts response
 */
export interface ProfitabilityAlertsResponse {
  alerts: ProfitabilityAlert[];
  counts: {
    total: number;
    critical: number;
    warning: number;
    info: number;
  };
}

/**
 * Helper: Get status color class for Tailwind
 */
export function getStatusColor(status: ProfitabilityStatus): string {
  switch (status) {
    case 'healthy':
      return 'text-green-400';
    case 'warning':
      return 'text-yellow-400';
    case 'critical':
      return 'text-orange-400';
    case 'loss':
      return 'text-red-400';
    default:
      return 'text-gray-400';
  }
}

/**
 * Helper: Get status background color class for Tailwind
 */
export function getStatusBgColor(status: ProfitabilityStatus): string {
  switch (status) {
    case 'healthy':
      return 'bg-green-500/20';
    case 'warning':
      return 'bg-yellow-500/20';
    case 'critical':
      return 'bg-orange-500/20';
    case 'loss':
      return 'bg-red-500/20';
    default:
      return 'bg-gray-500/20';
  }
}

/**
 * Helper: Get trend icon direction
 */
export function getTrendIcon(direction: TrendDirection | CostTrend): 'up' | 'down' | 'flat' {
  switch (direction) {
    case 'improving':
    case 'up':
      return 'up';
    case 'declining':
    case 'down':
      return 'down';
    default:
      return 'flat';
  }
}

/**
 * Helper: Get severity color
 */
export function getSeverityColor(severity: AlertSeverity): string {
  switch (severity) {
    case 'critical':
      return 'text-red-400';
    case 'warning':
      return 'text-yellow-400';
    case 'info':
      return 'text-blue-400';
    default:
      return 'text-gray-400';
  }
}

/**
 * Helper: Format currency with symbol
 */
export function formatCurrency(amount: number, currency: string = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Helper: Format percentage
 */
export function formatPercentage(value: number, showSign: boolean = false): string {
  const sign = showSign && value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

/**
 * Helper: Get profitability status label
 */
export function getStatusLabel(status: ProfitabilityStatus): string {
  switch (status) {
    case 'healthy':
      return 'Healthy';
    case 'warning':
      return 'Needs Attention';
    case 'critical':
      return 'Critical';
    case 'loss':
      return 'Operating at Loss';
    default:
      return 'Unknown';
  }
}
