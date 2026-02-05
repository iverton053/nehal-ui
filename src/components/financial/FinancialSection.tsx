/**
 * Financial Section
 *
 * Main container for all financial features. Provides tab navigation between:
 * 1. Profitability Intelligence - Agency-wide profitability & cost insights (auto-derived)
 * 2. Client Billing - Client-specific invoices, payments, projects
 *
 * The Profitability view is now the default as it provides the most actionable
 * insights for agency owners without requiring client selection.
 *
 * Created: January 2026
 */

import React, { lazy, Suspense } from 'react';
import {
  BarChart3,
  FileText,
  TrendingUp,
  DollarSign,
  Users,
  Loader,
} from 'lucide-react';
import { useTabState } from '../../hooks/useSectionState';

// Lazy load heavy components
const ProfitabilityDashboard = lazy(() => import('./ProfitabilityDashboard'));
const FinancialDashboard = lazy(() => import('./FinancialDashboard'));

type FinancialTab = 'profitability' | 'billing';

interface TabConfig {
  id: FinancialTab;
  label: string;
  description: string;
  icon: React.ElementType;
}

const tabs: TabConfig[] = [
  {
    id: 'profitability',
    label: 'Profitability Intelligence',
    description: 'Agency-wide cost & profitability insights',
    icon: TrendingUp,
  },
  {
    id: 'billing',
    label: 'Client Billing',
    description: 'Invoices, payments & projects',
    icon: FileText,
  },
];

const LoadingFallback: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => (
  <div className="flex items-center justify-center py-16">
    <div className="text-center">
      <Loader className="w-8 h-8 animate-spin text-primary-400 mx-auto mb-3" />
      <p className="text-gray-400">{message}</p>
    </div>
  </div>
);

const FinancialSection: React.FC = () => {
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<FinancialTab>('financial-section', 'profitability');

  return (
    <div className="space-y-6">
      {/* Header with Tab Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <DollarSign className="text-emerald-400" />
            Financials
          </h1>
          <p className="text-gray-400 mt-1">
            {activeTab === 'profitability'
              ? 'Understand where your agency makes or loses money'
              : 'Manage client invoices, payments, and projects'}
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-dark-card rounded-xl border border-dark-border p-1 inline-flex">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20'
                  : 'text-gray-400 hover:text-white hover:bg-dark-hover'
              }`}
            >
              <Icon size={18} />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <Suspense fallback={<LoadingFallback message="Loading financial data..." />}>
        {activeTab === 'profitability' && <ProfitabilityDashboard />}
        {activeTab === 'billing' && <FinancialDashboard />}
      </Suspense>

      {/* Feature Highlight (Only on first visit or when no data) */}
      {activeTab === 'profitability' && (
        <div className="bg-gradient-to-r from-primary-900/20 to-emerald-900/20 border border-primary-800/30 rounded-xl p-4 mt-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary-500/20 rounded-lg shrink-0">
              <BarChart3 className="text-primary-400" size={20} />
            </div>
            <div>
              <h4 className="text-white font-medium mb-1">
                Auto-Derived Profitability Insights
              </h4>
              <p className="text-sm text-gray-400">
                This dashboard automatically calculates profitability by analyzing your usage data
                (AI credits, emails, workflows) and comparing it against client revenue.
                No manual data entry required.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialSection;
