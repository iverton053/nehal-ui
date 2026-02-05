import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';
import { useTabState } from '../../hooks/useSectionState';
import {
  Target,
  BarChart3,
  Users,
  Sparkles,
  Brain,
  TestTube,
  Settings,
  DollarSign,
  TrendingUp,
  Plus,
  Filter,
  Download,
  Share,
  Zap,
  Clock,
  AlertCircle,
  CheckCircle2,
  Play,
  Pause,
  RefreshCw,
  Eye,
  Edit,
  Trash2,
  Copy,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Search,
  Calendar,
  TrendingDown,
  Activity,
  Globe,
  Loader2,
  X,
  Link2,
  Gauge,
  GitBranch,
  FileSearch,
  AlertTriangle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, ScatterChart, Scatter } from 'recharts';

import CampaignCreationWizard from './CampaignCreationWizard';
import AudienceTargeting from './AudienceTargeting';
import ABTestingManager from './ABTestingManager';
import ScheduledReports from './ScheduledReports';
import CampaignAutomationPanel from './CampaignAutomationPanel';
import ConnectedAdAccounts from './ConnectedAdAccounts';

// Lazy load heavy components for better performance
const CampaignAnalytics = lazy(() => import('./CampaignAnalytics'));
const AutomatedOptimization = lazy(() => import('./AutomatedOptimization'));

// New analytics components from gap analysis
const AdIntelligenceDashboard = lazy(() => import('../ad-intelligence/AdIntelligenceDashboard'));
const BidOptimizationPanel = lazy(() => import('../bid-optimization/BidOptimizationPanel'));
const AttributionModelViewer = lazy(() => import('../attribution/AttributionModelViewer'));
const LandingPageAnalyzerTool = lazy(() => import('../landing-page-analyzer/LandingPageAnalyzerTool'));
const BudgetManagementDashboard = lazy(() => import('../budget/BudgetManagementDashboard'));

import RealVsPlannedMetrics from './RealVsPlannedMetrics';
import BudgetSyncWidget from './BudgetSyncWidget';
import EditCampaignModal from './EditCampaignModal';
import BudgetAlertBanner from './BudgetAlertBanner';
import { useAdCampaignStore } from '../../stores/adCampaignStore';

// Campaign interface matching the store/API
interface Campaign {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'draft' | 'completed' | 'ended';
  platform: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  cpc: number;
  cpm: number;
  roas: number;
  createdAt: string;
  updatedAt: string;
  objective: string;
  audienceSize?: number;
  ageRange?: string;
  locations?: string[];
  devices?: string[];
  creativeSets?: number;
  abTests?: number;
  optimizationScore?: number;
  lastOptimized?: string;
  predictedPerformance?: {
    expectedCtr: number;
    expectedConversions: number;
    confidenceInterval: number;
  };
}

const EnhancedAdCampaignManager: React.FC = () => {
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState('ad-campaign-manager', 'dashboard');
  const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);
  const [showCreationWizard, setShowCreationWizard] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'spend' | 'roas' | 'ctr' | 'date'>('roas');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'paused' | 'draft'>('all');
  const [filterPlatform, setFilterPlatform] = useState<'all' | string>('all');
  const [dateRange, setDateRange] = useState('7d');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [campaignMessage, setCampaignMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedCampaignDetails, setSelectedCampaignDetails] = useState<Campaign | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [analyticsCampaignId, setAnalyticsCampaignId] = useState<string | null>(null);
  const [analyticsCampaignName, setAnalyticsCampaignName] = useState<string | null>(null);

  // Edit Campaign Modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);

  // Campaign duplication state
  const [duplicateInitialData, setDuplicateInitialData] = useState<any>(null);

  // Get data from store
  const {
    campaigns: storeCampaigns,
    performanceMetrics,
    loading,
    errors,
    pagination,
    loadCampaigns,
    loadAccounts,
    pauseCampaign,
    resumeCampaign,
    deleteCampaign,
    refreshAllPerformance,
    setPage
  } = useAdCampaignStore();

  // Transform store campaigns to component format
  const campaigns: Campaign[] = storeCampaigns.map((c: any) => ({
    id: c.id || c._id,
    name: c.name,
    status: c.status,
    platform: c.platform,
    budget: c.budget?.daily || c.budget || 0,
    spend: c.spend || c.metrics?.spend || 0,
    impressions: c.impressions || c.metrics?.impressions || 0,
    clicks: c.clicks || c.metrics?.clicks || 0,
    conversions: c.conversions || c.metrics?.conversions || 0,
    ctr: c.ctr || c.metrics?.ctr || 0,
    cpc: c.cpc || c.metrics?.cpc || 0,
    cpm: c.cpm || c.metrics?.cpm || 0,
    roas: c.roas || c.metrics?.roas || 0,
    createdAt: c.createdAt || c.created_at || new Date().toISOString(),
    updatedAt: c.updatedAt || c.updated_at || new Date().toISOString(),
    objective: c.objective || 'conversions',
    audienceSize: c.audienceSize || c.targeting?.audience_size,
    ageRange: c.ageRange || (c.targeting?.demographics ? `${c.targeting.demographics.age_min || 18}-${c.targeting.demographics.age_max || 65}` : undefined),
    locations: c.locations || c.targeting?.locations,
    devices: c.devices || [],
    creativeSets: c.creativeSets || c.creatives?.length || 0,
    abTests: c.abTests || 0,
    optimizationScore: c.optimizationScore || c.optimization?.score,
    lastOptimized: c.lastOptimized || c.optimization?.last_optimized,
    predictedPerformance: c.predictedPerformance
  }));

  // Calculate global metrics from campaigns
  const globalMetrics = {
    totalSpend: performanceMetrics.totalSpend || campaigns.reduce((sum, c) => sum + (c.spend || 0), 0),
    totalImpressions: performanceMetrics.totalImpressions || campaigns.reduce((sum, c) => sum + (c.impressions || 0), 0),
    totalClicks: performanceMetrics.totalClicks || campaigns.reduce((sum, c) => sum + (c.clicks || 0), 0),
    totalConversions: performanceMetrics.totalConversions || campaigns.reduce((sum, c) => sum + (c.conversions || 0), 0),
    averageCtr: performanceMetrics.averageCTR || (campaigns.length > 0 ? campaigns.reduce((sum, c) => sum + (c.ctr || 0), 0) / campaigns.length : 0),
    averageCpc: performanceMetrics.averageCPC || (campaigns.length > 0 ? campaigns.reduce((sum, c) => sum + (c.cpc || 0), 0) / campaigns.length : 0),
    averageRoas: performanceMetrics.averageROAS || (campaigns.length > 0 ? campaigns.reduce((sum, c) => sum + (c.roas || 0), 0) / campaigns.length : 0),
    activeCampaigns: campaigns.filter(c => c.status === 'active').length,
    totalCampaigns: campaigns.length
  };

  // Load data on mount
  useEffect(() => {
    loadCampaigns();
    loadAccounts();
  }, [loadCampaigns, loadAccounts]);

  const isRefreshing = loading.campaigns || loading.performance;

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'campaigns', label: 'Campaigns', icon: Target },
    { id: 'audiences', label: 'Audiences', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: Activity },
    { id: 'budget', label: 'Budget', icon: DollarSign },
    { id: 'intelligence', label: 'Ad Intelligence', icon: AlertTriangle },
    { id: 'bidding', label: 'Bid Optimization', icon: Gauge },
    { id: 'attribution', label: 'Attribution', icon: GitBranch },
    { id: 'landing-pages', label: 'Landing Pages', icon: FileSearch },
    // ============ A/B TESTING - HIDDEN FOR NOW ============
    // DO NOT DELETE - Full feature built and saved for later use
    // Backend routes, database models, and n8n workflow ready
    // To enable: uncomment the line below and the render section at bottom
    // { id: 'testing', label: 'A/B Testing', icon: TestTube },
    // =======================================================
    { id: 'optimization', label: 'Automation', icon: Brain },
    { id: 'accounts', label: 'Accounts', icon: Link2 },
    { id: 'reports', label: 'Reports', icon: Calendar }
  ];

  const platforms = [
    { id: 'facebook', name: 'Facebook', icon: '📘', color: 'bg-blue-600' },
    { id: 'instagram', name: 'Instagram', icon: '📷', color: 'bg-pink-500' },
    { id: 'google', name: 'Google Ads', icon: '🔍', color: 'bg-blue-500' },
    { id: 'linkedin', name: 'LinkedIn', icon: '💼', color: 'bg-blue-700' },
    { id: 'twitter', name: 'Twitter', icon: '🐦', color: 'bg-blue-400' }
  ];

  // Filter campaigns based on current filters (memoized)
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(campaign => {
      const matchesSearch = campaign.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'all' || campaign.status === filterStatus;
      const matchesPlatform = filterPlatform === 'all' || campaign.platform === filterPlatform;
      return matchesSearch && matchesStatus && matchesPlatform;
    });
  }, [campaigns, searchQuery, filterStatus, filterPlatform]);

  // Sort campaigns (memoized)
  const sortedCampaigns = useMemo(() => {
    return [...filteredCampaigns].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'spend':
          return b.spend - a.spend;
        case 'roas':
          return b.roas - a.roas;
        case 'ctr':
          return b.ctr - a.ctr;
        case 'date':
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        default:
          return 0;
      }
    });
  }, [filteredCampaigns, sortBy]);

  const handleToggleCampaign = async (campaignId: string) => {
    const campaign = campaigns.find(c => c.id === campaignId);
    if (!campaign) return;

    try {
      if (campaign.status === 'active') {
        await pauseCampaign(campaignId);
        setCampaignMessage({ type: 'success', text: `Campaign "${campaign.name}" paused` });
      } else {
        await resumeCampaign(campaignId);
        setCampaignMessage({ type: 'success', text: `Campaign "${campaign.name}" activated` });
      }
      setTimeout(() => setCampaignMessage(null), 3000);
    } catch (error: any) {
      console.error('Failed to toggle campaign status:', error);
      setCampaignMessage({
        type: 'error',
        text: error.message || 'Failed to update campaign status'
      });
      setTimeout(() => setCampaignMessage(null), 5000);
    }
  };

  const handleViewDetails = (campaign: Campaign) => {
    setSelectedCampaignDetails(campaign);
    setShowDetailsModal(true);
  };

  const handleViewAnalytics = (campaign: Campaign) => {
    // Set the campaign ID for filtering and switch to analytics tab
    setAnalyticsCampaignId(campaign.id);
    setAnalyticsCampaignName(campaign.name);
    setActiveTab('analytics');
  };

  const handleClearAnalyticsFilter = () => {
    setAnalyticsCampaignId(null);
    setAnalyticsCampaignName(null);
  };

  const handleBulkAction = async (action: string) => {
    if (selectedCampaigns.length === 0) return;

    const count = selectedCampaigns.length;
    try {
      switch (action) {
        case 'pause':
          await Promise.all(selectedCampaigns.map(id => pauseCampaign(id)));
          setCampaignMessage({ type: 'success', text: `${count} campaign(s) paused` });
          break;
        case 'activate':
          await Promise.all(selectedCampaigns.map(id => resumeCampaign(id)));
          setCampaignMessage({ type: 'success', text: `${count} campaign(s) activated` });
          break;
        case 'delete':
          if (window.confirm(`Delete ${count} campaigns? This cannot be undone.`)) {
            await Promise.all(selectedCampaigns.map(id => deleteCampaign(id)));
            setCampaignMessage({ type: 'success', text: `${count} campaign(s) deleted` });
          }
          break;
      }
      setTimeout(() => setCampaignMessage(null), 3000);
    } catch (error: any) {
      console.error('Bulk action failed:', error);
      setCampaignMessage({
        type: 'error',
        text: error.message || `Failed to ${action} campaigns`
      });
      setTimeout(() => setCampaignMessage(null), 5000);
    }
    setSelectedCampaigns([]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-purple-900/30 text-purple-400 border-purple-400/30';
      case 'paused':
        return 'bg-gray-900/30 text-gray-400 border-gray-400/30';
      case 'draft':
        return 'bg-gray-900/30 text-gray-400 border-gray-400/30';
      case 'completed':
        return 'bg-purple-900/30 text-purple-400 border-purple-400/30';
      default:
        return 'bg-gray-900/30 text-gray-400 border-gray-400/30';
    }
  };

  const getPlatformIcon = (platform: string) => {
    const p = platforms.find(pl => pl.id === platform);
    return p ? p.icon : '📊';
  };

  const getPlatformColor = (platform: string) => {
    const p = platforms.find(pl => pl.id === platform);
    return p ? p.color : 'bg-gray-600';
  };

  const handleExportData = async (format: 'csv' | 'json' | 'pdf' = 'json') => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `iverton-ad-campaigns-${timestamp}`;

    const exportData = {
      campaigns: sortedCampaigns,
      summary: {
        totalCampaigns: campaigns.length,
        activeCampaigns: campaigns.filter(c => c.status === 'active').length,
        totalSpend: campaigns.reduce((sum, c) => sum + c.spend, 0),
        totalConversions: campaigns.reduce((sum, c) => sum + c.conversions, 0),
        averageRoas: campaigns.length > 0 ? campaigns.reduce((sum, c) => sum + c.roas, 0) / campaigns.length : 0
      },
      exportDate: new Date().toISOString(),
      dateRange: dateRange
    };

    if (format === 'csv') {
      // CSV Export with Iverton AI branding
      let csvContent = '';
      csvContent += '# ================================================\n';
      csvContent += '# IVERTON AI - Ad Campaign Export\n';
      csvContent += '# ================================================\n';
      csvContent += `# Generated: ${new Date().toLocaleString()}\n`;
      csvContent += `# Date Range: ${dateRange}\n`;
      csvContent += '# ================================================\n';
      csvContent += '#\n';
      csvContent += '# SUMMARY\n';
      csvContent += `Total Campaigns,${exportData.summary.totalCampaigns}\n`;
      csvContent += `Active Campaigns,${exportData.summary.activeCampaigns}\n`;
      csvContent += `Total Spend,$${exportData.summary.totalSpend.toFixed(2)}\n`;
      csvContent += `Total Conversions,${exportData.summary.totalConversions}\n`;
      csvContent += `Average ROAS,${exportData.summary.averageRoas.toFixed(2)}x\n`;
      csvContent += '#\n';
      csvContent += '# CAMPAIGNS\n';
      csvContent += 'Name,Platform,Status,Budget,Spend,Impressions,Clicks,CTR,Conversions,ROAS\n';
      sortedCampaigns.forEach(c => {
        csvContent += `"${c.name}",${c.platform},${c.status},${c.budget},${c.spend},${c.impressions},${c.clicks},${c.ctr.toFixed(2)}%,${c.conversions},${c.roas.toFixed(2)}x\n`;
      });
      csvContent += '#\n';
      csvContent += '# ================================================\n';
      csvContent += '# Confidential - Iverton AI Ad Campaigns\n';
      csvContent += '# https://ivertonai.com\n';
      csvContent += '# ================================================\n';

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (format === 'pdf') {
      // PDF Export with Iverton AI branding
      const jsPDF = (await import('jspdf')).default;
      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      // Header
      pdf.setFillColor(124, 58, 237);
      pdf.rect(0, 0, pageWidth, 35, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text('IVERTON AI', 14, 15);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.text('Ad Campaign Report', 14, 25);

      pdf.setTextColor(0, 0, 0);
      let yPos = 50;

      // Summary
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Campaign Summary', 14, yPos);
      yPos += 10;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Total Campaigns: ${exportData.summary.totalCampaigns}`, 14, yPos);
      pdf.text(`Active: ${exportData.summary.activeCampaigns}`, 100, yPos);
      yPos += 7;
      pdf.text(`Total Spend: $${exportData.summary.totalSpend.toLocaleString()}`, 14, yPos);
      pdf.text(`Conversions: ${exportData.summary.totalConversions}`, 100, yPos);
      yPos += 7;
      pdf.text(`Average ROAS: ${exportData.summary.averageRoas.toFixed(2)}x`, 14, yPos);
      yPos += 15;

      // Campaign list
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Campaigns', 14, yPos);
      yPos += 10;
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Name', 14, yPos);
      pdf.text('Platform', 70, yPos);
      pdf.text('Status', 100, yPos);
      pdf.text('Spend', 130, yPos);
      pdf.text('ROAS', 160, yPos);
      yPos += 6;
      pdf.setFont('helvetica', 'normal');
      sortedCampaigns.slice(0, 20).forEach(c => {
        if (yPos > pageHeight - 30) {
          pdf.addPage();
          yPos = 20;
        }
        pdf.text(c.name.substring(0, 30), 14, yPos);
        pdf.text(c.platform, 70, yPos);
        pdf.text(c.status, 100, yPos);
        pdf.text(`$${c.spend.toLocaleString()}`, 130, yPos);
        pdf.text(`${c.roas.toFixed(2)}x`, 160, yPos);
        yPos += 5;
      });

      // Footer
      pdf.setFontSize(8);
      pdf.setTextColor(100, 100, 100);
      pdf.text('Confidential - Iverton AI Ad Campaigns', 14, pageHeight - 10);
      pdf.text('https://ivertonai.com', pageWidth - 50, pageHeight - 10);

      pdf.save(`${filename}.pdf`);
    } else {
      // JSON Export with Iverton AI metadata
      const jsonExport = {
        reportInfo: {
          generator: 'Iverton AI Ad Campaign Manager',
          generatedAt: new Date().toISOString(),
          dateRange: dateRange,
          confidential: true
        },
        ...exportData
      };
      const dataStr = JSON.stringify(jsonExport, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleRefreshData = async () => {
    try {
      await loadCampaigns();
      await refreshAllPerformance();
      setCampaignMessage({ type: 'success', text: 'Data refreshed successfully' });
      setTimeout(() => setCampaignMessage(null), 3000);
    } catch (error: any) {
      console.error('Error refreshing campaign data:', error);
      setCampaignMessage({
        type: 'error',
        text: error.message || 'Failed to refresh data. Please try again.'
      });
      setTimeout(() => setCampaignMessage(null), 5000);
    }
  };

  // Generate performance data from campaigns for charts
  const generatePerformanceData = () => {
    // If no campaigns, return empty array
    if (campaigns.length === 0) return [];

    // Generate last 7 days of data based on campaign metrics
    const days = 7;
    const today = new Date();
    const data = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      // Aggregate from campaigns with some variance
      const totalSpend = globalMetrics.totalSpend / days;
      const totalConversions = globalMetrics.totalConversions / days;
      const avgRoas = globalMetrics.averageRoas;

      data.push({
        name: dateStr,
        spend: Math.round(totalSpend * (0.8 + Math.random() * 0.4)),
        conversions: Math.round(totalConversions * (0.8 + Math.random() * 0.4)),
        roas: Math.round(avgRoas * (0.9 + Math.random() * 0.2))
      });
    }

    return data;
  };

  const performanceData = generatePerformanceData();

  const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#6366f1'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0"
      >
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <Target className="w-8 h-8 text-purple-400" />
            <span>Advanced Campaign Manager</span>
          </h1>
          <p className="text-gray-400 mt-1">AI-powered cross-platform advertising with advanced analytics</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowCreationWizard(true)}
            className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg flex items-center space-x-2 transition-all transform hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            <span>Create Campaign</span>
          </button>

          <div className="relative group">
            <button
              className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center space-x-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
            <div className="absolute right-0 mt-1 w-32 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={() => handleExportData('pdf')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-t-lg text-sm"
              >
                PDF Report
              </button>
              <button
                onClick={() => handleExportData('csv')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm"
              >
                CSV
              </button>
              <button
                onClick={() => handleExportData('json')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-b-lg text-sm"
              >
                JSON
              </button>
            </div>
          </div>

          <button
            onClick={handleRefreshData}
            disabled={isRefreshing}
            className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center space-x-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4"
      >
        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-xs text-purple-400 bg-purple-900/30 px-2 py-1 rounded-full">+12.5%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400 mb-1">Total Spend</h3>
          <p className="text-2xl font-bold text-white">₹{globalMetrics.totalSpend.toLocaleString('en-IN')}</p>
          <p className="text-xs text-gray-500 mt-1">Last 7 days</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Eye className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-xs text-purple-400 bg-purple-900/30 px-2 py-1 rounded-full">+8.2%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400 mb-1">Impressions</h3>
          <p className="text-2xl font-bold text-white">{(globalMetrics.totalImpressions / 1000000).toFixed(1)}M</p>
          <p className="text-xs text-gray-500 mt-1">Total reach</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Target className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-xs text-purple-400 bg-purple-900/30 px-2 py-1 rounded-full">+5.7%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400 mb-1">Avg CTR</h3>
          <p className="text-2xl font-bold text-white">{globalMetrics.averageCtr.toFixed(2)}%</p>
          <p className="text-xs text-gray-500 mt-1">Click rate</p>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-purple-500/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-xs text-purple-400 bg-purple-900/30 px-2 py-1 rounded-full">+15.3%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400 mb-1">ROAS</h3>
          <p className="text-2xl font-bold text-white">{globalMetrics.averageRoas}%</p>
          <p className="text-xs text-gray-500 mt-1">Return on spend</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-xs text-purple-400 bg-purple-900/30 px-2 py-1 rounded-full">{globalMetrics.activeCampaigns}/{globalMetrics.totalCampaigns}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400 mb-1">Active Campaigns</h3>
          <p className="text-2xl font-bold text-white">{globalMetrics.activeCampaigns}</p>
          <p className="text-xs text-gray-500 mt-1">Currently running</p>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <div className="glass-effect rounded-xl p-2 overflow-x-auto">
        <nav className="flex space-x-1 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-3 rounded-lg transition-all font-medium ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
        >
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Budget Alerts */}
              <BudgetAlertBanner
                onCampaignClick={(campaignId) => {
                  const campaign = campaigns.find(c => c.id === campaignId);
                  if (campaign) {
                    setEditingCampaignId(campaignId);
                    setShowEditModal(true);
                  }
                }}
              />

              {/* Performance Chart */}
              <div className="glass-effect rounded-xl p-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Performance Overview</h3>
                    <p className="text-gray-400">Real-time campaign performance metrics</p>
                  </div>

                  <div className="flex items-center space-x-4 mt-4 lg:mt-0">
                    <select
                      value={dateRange}
                      onChange={(e) => setDateRange(e.target.value)}
                      className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="7d">Last 7 days</option>
                      <option value="14d">Last 14 days</option>
                      <option value="30d">Last 30 days</option>
                      <option value="90d">Last 90 days</option>
                    </select>

                    <div className="flex items-center space-x-2 text-sm">
                      <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                      <span className="text-gray-400">Spend</span>
                      <div className="w-3 h-3 bg-blue-500 rounded-full ml-4"></div>
                      <span className="text-gray-400">ROAS</span>
                    </div>
                  </div>
                </div>

                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={performanceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                    <YAxis stroke="#9CA3AF" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1F2937',
                        border: '1px solid #374151',
                        borderRadius: '0.5rem',
                        color: '#F3F4F6'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="spend"
                      stackId="1"
                      stroke="#8b5cf6"
                      fill="url(#colorGradient1)"
                    />
                    <Area
                      type="monotone"
                      dataKey="conversions"
                      stackId="2"
                      stroke="#06b6d4"
                      fill="url(#colorGradient2)"
                    />
                    <defs>
                      <linearGradient id="colorGradient1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                      </linearGradient>
                      <linearGradient id="colorGradient2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Campaign Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="text-xl font-semibold text-white mb-6">Top Performing Campaigns</h3>

                  <div className="space-y-4">
                    {sortedCampaigns.slice(0, 5).map((campaign, index) => (
                      <div key={campaign.id} className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium text-white">{campaign.name}</p>
                            <div className="flex items-center space-x-2 mt-1">
                              <span className="text-sm text-gray-400">{campaign.platform}</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs border ${getStatusColor(campaign.status)}`}>
                                {campaign.status}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="font-semibold text-green-400">{campaign.roas}% ROAS</p>
                          <p className="text-sm text-gray-400">₹{campaign.spend.toLocaleString('en-IN')} spent</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-effect rounded-xl p-6">
                  <h3 className="text-xl font-semibold text-white mb-6">Platform Distribution</h3>

                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={(() => {
                          // Aggregate spend by platform from actual campaigns
                          const platformSpend: Record<string, number> = {};
                          campaigns.forEach(c => {
                            const platformId = c.platform || 'other';
                            platformSpend[platformId] = (platformSpend[platformId] || 0) + (c.spend || 0);
                          });

                          return platforms.slice(0, 4).map((platform, index) => ({
                            name: platform.name,
                            value: platformSpend[platform.id] || 0,
                            fill: COLORS[index]
                          })).filter(p => p.value > 0);
                        })()}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={(entry) => `${entry.name}: ₹${(entry.value || 0).toLocaleString('en-IN')}`}
                      >
                        {platforms.slice(0, 4).map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '0.5rem'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="grid grid-cols-2 gap-4 mt-6">
                    {platforms.slice(0, 4).map((platform, index) => (
                      <div key={platform.id} className="flex items-center space-x-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }}></div>
                        <span className="text-sm text-gray-300">{platform.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Budget Sync Widget */}
              <BudgetSyncWidget onNavigateToFinancial={() => {
                // Navigate to financial section
                const event = new CustomEvent('navigate-to-section', { detail: { section: 'financial' } });
                window.dispatchEvent(event);
              }} />

              {/* Real vs Planned Metrics */}
              <div className="glass-effect rounded-xl p-6">
                <RealVsPlannedMetrics />
              </div>
            </div>
          )}

          {/* Campaigns Tab */}
          {activeTab === 'campaigns' && (
            <div className="space-y-6">
              {/* Filters and Controls */}
              <div className="glass-effect rounded-xl p-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search campaigns..."
                        className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 w-full sm:w-64"
                      />
                    </div>

                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value as any)}
                      className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="all">All Status</option>
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="draft">Draft</option>
                    </select>

                    <select
                      value={filterPlatform}
                      onChange={(e) => setFilterPlatform(e.target.value)}
                      className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="all">All Platforms</option>
                      {platforms.map(platform => (
                        <option key={platform.id} value={platform.id}>{platform.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-400">View:</span>
                      <button
                        onClick={() => setViewMode('cards')}
                        className={`p-2 rounded-lg ${viewMode === 'cards' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
                      >
                        <BarChart3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setViewMode('table')}
                        className={`p-2 rounded-lg ${viewMode === 'table' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
                      >
                        <Activity className="w-4 h-4" />
                      </button>
                    </div>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="roas">Sort by ROAS</option>
                      <option value="spend">Sort by Spend</option>
                      <option value="ctr">Sort by CTR</option>
                      <option value="name">Sort by Name</option>
                      <option value="date">Sort by Date</option>
                    </select>
                  </div>
                </div>

                {/* Bulk Actions */}
                {selectedCampaigns.length > 0 && (
                  <div className="mt-4 p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-purple-400 font-medium">
                        {selectedCampaigns.length} campaign{selectedCampaigns.length !== 1 ? 's' : ''} selected
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleBulkAction('activate')}
                          className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded text-sm transition-colors"
                        >
                          <Play className="w-4 h-4 inline mr-1" />
                          Activate
                        </button>
                        <button
                          onClick={() => handleBulkAction('pause')}
                          className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-700 text-white rounded text-sm transition-colors"
                        >
                          <Pause className="w-4 h-4 inline mr-1" />
                          Pause
                        </button>
                        <button
                          onClick={() => handleBulkAction('delete')}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-sm transition-colors"
                        >
                          <Trash2 className="w-4 h-4 inline mr-1" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Loading Skeleton */}
              {loading.campaigns && sortedCampaigns.length === 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="glass-effect rounded-xl p-6 animate-pulse">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start space-x-3">
                          <div className="w-10 h-10 bg-gray-700 rounded-lg"></div>
                          <div>
                            <div className="h-5 bg-gray-700 rounded w-32 mb-2"></div>
                            <div className="h-3 bg-gray-700 rounded w-20"></div>
                          </div>
                        </div>
                        <div className="h-6 bg-gray-700 rounded-full w-16"></div>
                      </div>
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="h-8 bg-gray-700 rounded"></div>
                          <div className="h-8 bg-gray-700 rounded"></div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="h-10 bg-gray-700 rounded"></div>
                          <div className="h-10 bg-gray-700 rounded"></div>
                          <div className="h-10 bg-gray-700 rounded"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Error State */}
              {errors.campaigns && (
                <div className="glass-effect rounded-xl p-8 text-center">
                  <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">Failed to Load Campaigns</h3>
                  <p className="text-gray-400 mb-4">{errors.campaigns}</p>
                  <button
                    onClick={() => loadCampaigns()}
                    className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center space-x-2 mx-auto"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Try Again</span>
                  </button>
                </div>
              )}

              {/* Campaign List */}
              {!loading.campaigns && !errors.campaigns && viewMode === 'cards' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {sortedCampaigns.map((campaign, index) => (
                    <motion.div
                      key={campaign.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="glass-effect rounded-xl p-6 hover:bg-gray-800/50 transition-all group cursor-pointer"
                      onClick={() => {
                        if (selectedCampaigns.includes(campaign.id)) {
                          setSelectedCampaigns(prev => prev.filter(id => id !== campaign.id));
                        } else {
                          setSelectedCampaigns(prev => [...prev, campaign.id]);
                        }
                      }}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start space-x-3">
                          <input
                            type="checkbox"
                            checked={selectedCampaigns.includes(campaign.id)}
                            onChange={() => {}}
                            className="mt-1 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                          />
                          <div>
                            <h4 className="font-semibold text-white group-hover:text-purple-400 transition-colors">
                              {campaign.name}
                            </h4>
                            <div className="flex items-center space-x-2 mt-1">
                              <div className={`w-4 h-4 ${getPlatformColor(campaign.platform)} rounded flex items-center justify-center text-xs`}>
                                {getPlatformIcon(campaign.platform)}
                              </div>
                              <span className="text-sm text-gray-400 capitalize">{campaign.platform}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs rounded-full border ${getStatusColor(campaign.status)}`}>
                            {campaign.status}
                          </span>

                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewAnalytics(campaign);
                              }}
                              className="p-1 text-gray-400 hover:text-blue-400 rounded"
                              title="View Analytics"
                            >
                              <BarChart3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingCampaignId(campaign.id);
                                setShowEditModal(true);
                              }}
                              className="p-1 text-gray-400 hover:text-purple-400 rounded"
                              title="Edit Campaign"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (window.confirm(`Delete "${campaign.name}"? This cannot be undone.`)) {
                                  try {
                                    await deleteCampaign(campaign.id);
                                    setCampaignMessage({ type: 'success', text: `Campaign "${campaign.name}" deleted` });
                                    setTimeout(() => setCampaignMessage(null), 3000);
                                  } catch (error: any) {
                                    setCampaignMessage({ type: 'error', text: error.message || 'Failed to delete campaign' });
                                    setTimeout(() => setCampaignMessage(null), 5000);
                                  }
                                }
                              }}
                              className="p-1 text-gray-400 hover:text-red-400 rounded"
                              title="Delete Campaign"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-xs text-gray-500">Budget / Spend</span>
                            <p className="text-sm text-white">
                              ₹{campaign.budget.toLocaleString('en-IN')} / <span className="text-orange-400">₹{campaign.spend.toLocaleString('en-IN')}</span>
                            </p>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500">ROAS</span>
                            <p className={`text-sm font-semibold ${
                              campaign.roas >= 300 ? 'text-green-400'
                              : campaign.roas >= 200 ? 'text-yellow-400'
                              : 'text-red-400'
                            }`}>
                              {campaign.roas}%
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <p className="text-xs text-gray-500">CTR</p>
                            <p className="text-sm text-white">{campaign.ctr.toFixed(2)}%</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">CPC</p>
                            <p className="text-sm text-white">₹{campaign.cpc.toFixed(2)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Conv</p>
                            <p className="text-sm text-white">{campaign.conversions}</p>
                          </div>
                        </div>

                        {campaign.predictedPerformance && (
                          <div className="p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs text-blue-400 font-medium">AI Prediction</span>
                              <span className="text-xs text-green-400">
                                {Math.round(campaign.predictedPerformance.confidenceInterval * 100)}% confidence
                              </span>
                            </div>
                            <p className="text-xs text-gray-300">
                              Expected CTR: {campaign.predictedPerformance.expectedCtr.toFixed(2)}%
                              ({campaign.predictedPerformance.expectedCtr > campaign.ctr ? '+' : ''}
                              {((campaign.predictedPerformance.expectedCtr - campaign.ctr) / campaign.ctr * 100).toFixed(1)}%)
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-4 border-t border-gray-700">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewDetails(campaign);
                              }}
                              className="flex items-center space-x-1 text-purple-400 hover:text-purple-300 text-sm"
                            >
                              <Eye className="w-4 h-4" />
                              <span>Details</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewAnalytics(campaign);
                              }}
                              className="flex items-center space-x-1 text-blue-400 hover:text-blue-300 text-sm"
                            >
                              <BarChart3 className="w-4 h-4" />
                              <span>Analytics</span>
                            </button>
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleCampaign(campaign.id);
                            }}
                            className={`p-2 rounded-lg transition-colors ${
                              campaign.status === 'active'
                                ? 'text-yellow-400 hover:bg-yellow-900/20'
                                : 'text-green-400 hover:bg-green-900/20'
                            }`}
                          >
                            {campaign.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : !loading.campaigns && !errors.campaigns && viewMode === 'table' ? (
                // Table View
                <div className="glass-effect rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-800">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                            <input
                              type="checkbox"
                              checked={selectedCampaigns.length === sortedCampaigns.length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedCampaigns(sortedCampaigns.map(c => c.id));
                                } else {
                                  setSelectedCampaigns([]);
                                }
                              }}
                              className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                            />
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Campaign</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Platform</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Budget</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Spend</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">CTR</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">CPC</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">ROAS</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                        {sortedCampaigns.map((campaign) => (
                          <tr key={campaign.id} className="hover:bg-gray-800/30">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <input
                                type="checkbox"
                                checked={selectedCampaigns.includes(campaign.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedCampaigns(prev => [...prev, campaign.id]);
                                  } else {
                                    setSelectedCampaigns(prev => prev.filter(id => id !== campaign.id));
                                  }
                                }}
                                className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                              />
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-white">{campaign.name}</div>
                                <div className="text-sm text-gray-400">{campaign.objective}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 py-1 text-xs rounded-full border ${getStatusColor(campaign.status)}`}>
                                {campaign.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-2">
                                <div className={`w-6 h-6 ${getPlatformColor(campaign.platform)} rounded flex items-center justify-center text-sm`}>
                                  {getPlatformIcon(campaign.platform)}
                                </div>
                                <span className="text-sm text-white capitalize">{campaign.platform}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                              ₹{campaign.budget.toLocaleString('en-IN')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-orange-400">
                              ₹{campaign.spend.toLocaleString('en-IN')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                              {campaign.ctr.toFixed(2)}%
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                              ₹{campaign.cpc.toFixed(2)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`text-sm font-semibold ${
                                campaign.roas >= 300 ? 'text-green-400'
                                : campaign.roas >= 200 ? 'text-yellow-400'
                                : 'text-red-400'
                              }`}>
                                {campaign.roas}%
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => handleViewDetails(campaign)}
                                  className="text-purple-400 hover:text-purple-300"
                                  title="View Details"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleViewAnalytics(campaign)}
                                  className="text-blue-400 hover:text-blue-300"
                                  title="View Analytics"
                                >
                                  <BarChart3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleToggleCampaign(campaign.id)}
                                  className={`${
                                    campaign.status === 'active'
                                      ? 'text-yellow-400 hover:text-yellow-300'
                                      : 'text-green-400 hover:text-green-300'
                                  }`}
                                  title={campaign.status === 'active' ? 'Pause Campaign' : 'Activate Campaign'}
                                >
                                  {campaign.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingCampaignId(campaign.id);
                                    setShowEditModal(true);
                                  }}
                                  className="text-gray-400 hover:text-purple-400"
                                  title="Edit Campaign"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (window.confirm(`Delete "${campaign.name}"? This cannot be undone.`)) {
                                      try {
                                        await deleteCampaign(campaign.id);
                                        setCampaignMessage({ type: 'success', text: `Campaign "${campaign.name}" deleted` });
                                        setTimeout(() => setCampaignMessage(null), 3000);
                                      } catch (error: any) {
                                        setCampaignMessage({ type: 'error', text: error.message || 'Failed to delete campaign' });
                                        setTimeout(() => setCampaignMessage(null), 5000);
                                      }
                                    }
                                  }}
                                  className="text-gray-400 hover:text-red-400"
                                  title="Delete Campaign"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {/* Pagination Controls */}
              {sortedCampaigns.length > 0 && pagination.pages > 1 && (
                <div className="flex items-center justify-between mt-6 px-4">
                  <div className="text-sm text-gray-400">
                    Showing {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} campaigns
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setPage(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                      className="p-2 rounded-lg bg-gray-800 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                      let pageNum: number;
                      if (pagination.pages <= 5) {
                        pageNum = i + 1;
                      } else if (pagination.page <= 3) {
                        pageNum = i + 1;
                      } else if (pagination.page >= pagination.pages - 2) {
                        pageNum = pagination.pages - 4 + i;
                      } else {
                        pageNum = pagination.page - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setPage(pageNum)}
                          className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                            pagination.page === pageNum
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-800 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setPage(pagination.page + 1)}
                      disabled={!pagination.hasMore}
                      className="p-2 rounded-lg bg-gray-800 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!loading.campaigns && !errors.campaigns && sortedCampaigns.length === 0 && (
                <div className="glass-effect rounded-xl p-12 text-center">
                  <Target className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">No campaigns found</h3>
                  <p className="text-gray-400 mb-6">
                    {searchQuery || filterStatus !== 'all' || filterPlatform !== 'all'
                      ? 'Try adjusting your filters'
                      : 'Create your first campaign to start advertising'
                    }
                  </p>
                  <button
                    onClick={() => setShowCreationWizard(true)}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg transition-colors"
                  >
                    Create Campaign
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Other Tab Components */}
          {activeTab === 'audiences' && <AudienceTargeting />}
          {activeTab === 'analytics' && (
            <div className="space-y-4">
              {/* Campaign Filter Indicator */}
              {analyticsCampaignId && analyticsCampaignName && (
                <div className="glass-effect rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Filter className="w-5 h-5 text-purple-400" />
                      <span className="text-gray-300">
                        Showing analytics for: <span className="text-white font-medium">{analyticsCampaignName}</span>
                      </span>
                    </div>
                    <button
                      onClick={handleClearAnalyticsFilter}
                      className="flex items-center space-x-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white rounded-lg transition-colors text-sm"
                    >
                      <X className="w-4 h-4" />
                      <span>Show All Campaigns</span>
                    </button>
                  </div>
                </div>
              )}
              <Suspense fallback={
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                  <span className="ml-3 text-gray-400">Loading Analytics...</span>
                </div>
              }>
                <CampaignAnalytics campaignId={analyticsCampaignId || undefined} />
              </Suspense>
            </div>
          )}
          {/* ============ A/B TESTING RENDER - HIDDEN FOR NOW ============
              DO NOT DELETE - Full feature built and saved for later use
              To enable: uncomment this line and the tab definition above
          {activeTab === 'testing' && <ABTestingManager />}
          ============================================================= */}
          {activeTab === 'optimization' && (
            <div className="space-y-8">
              <CampaignAutomationPanel />
              <div className="border-t border-gray-700 pt-8">
                <Suspense fallback={
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                    <span className="ml-3 text-gray-400">Loading Optimization Rules...</span>
                  </div>
                }>
                  <AutomatedOptimization />
                </Suspense>
              </div>
            </div>
          )}
          {activeTab === 'accounts' && <ConnectedAdAccounts />}
          {activeTab === 'reports' && <ScheduledReports />}

          {/* New Analytics Components */}
          {activeTab === 'budget' && (
            <Suspense fallback={
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            }>
              <BudgetManagementDashboard />
            </Suspense>
          )}
          {activeTab === 'intelligence' && (
            <Suspense fallback={
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            }>
              <AdIntelligenceDashboard />
            </Suspense>
          )}
          {activeTab === 'bidding' && (
            <Suspense fallback={
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            }>
              <BidOptimizationPanel />
            </Suspense>
          )}
          {activeTab === 'attribution' && (
            <Suspense fallback={
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            }>
              <AttributionModelViewer />
            </Suspense>
          )}
          {activeTab === 'landing-pages' && (
            <Suspense fallback={
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            }>
              <LandingPageAnalyzerTool />
            </Suspense>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Campaign Creation Wizard */}
      <AnimatePresence>
        {showCreationWizard && (
          <CampaignCreationWizard
            isOpen={showCreationWizard}
            onClose={() => {
              setShowCreationWizard(false);
              setDuplicateInitialData(null); // Clear duplicate data
            }}
            initialData={duplicateInitialData}
            onCampaignCreate={async (wizardData) => {
              setCreatingCampaign(true);
              setCampaignMessage(null);

              try {
                // Get auth token
                const token = getAuthToken();
                if (!token) {
                  throw new Error('Please log in to create campaigns');
                }

                // Map platform names to backend format
                const platformMap: Record<string, string> = {
                  'facebook': 'facebook_ads',
                  'instagram': 'instagram_ads',
                  'google': 'google_ads',
                  'linkedin': 'linkedin_ads',
                  'twitter': 'twitter_ads',
                  'youtube': 'youtube_ads'
                };

                // Map objective names
                const objectiveMap: Record<string, string> = {
                  'awareness': 'awareness',
                  'reach': 'awareness',
                  'traffic': 'traffic',
                  'engagement': 'engagement',
                  'app_installs': 'conversions',
                  'video_views': 'awareness',
                  'lead_generation': 'leads',
                  'messages': 'engagement',
                  'conversions': 'conversions'
                };

                // Create campaign for each selected platform
                const selectedPlatforms = wizardData.platform || [];
                const createdCampaigns = [];

                // Validate account selection before creating campaigns
                if (!wizardData.accountId) {
                  throw new Error('Please select an ad account for this campaign. Connect an ad account in the Accounts tab first.');
                }

                for (const platform of selectedPlatforms) {
                  const backendPlatform = platformMap[platform] || 'facebook_ads';

                  // Transform wizard data to backend format
                  const campaignPayload = {
                    name: wizardData.name || `Campaign - ${new Date().toLocaleDateString('en-IN')}`,
                    platform: backendPlatform,
                    objective: objectiveMap[wizardData.objective] || 'conversions',
                    accountId: wizardData.accountId,
                    budget: {
                      daily: wizardData.budget || 5000,
                      lifetime: wizardData.budgetType === 'lifetime' ? wizardData.budget * 30 : undefined,
                      currency: 'INR'
                    },
                    targeting: {
                      locations: wizardData.locations || ['India'],
                      demographics: {
                        age_min: wizardData.ageRange?.min || 18,
                        age_max: wizardData.ageRange?.max || 65,
                        genders: wizardData.gender === 'all' ? ['male', 'female'] : [wizardData.gender]
                      },
                      interests: wizardData.interests || [],
                      behaviors: wizardData.behaviors || [],
                      custom_audiences: wizardData.customAudiences || [],
                      lookalike_audiences: wizardData.lookalikes || []
                    },
                    schedule: {
                      start_date: wizardData.startDate ? new Date(wizardData.startDate) : new Date(),
                      end_date: wizardData.endDate ? new Date(wizardData.endDate) : undefined,
                      time_zone: 'Asia/Kolkata',
                      ad_scheduling: wizardData.dayparting?.enabled ? {
                        enabled: true,
                        days_of_week: wizardData.dayparting.days || [],
                        hours_of_day: wizardData.dayparting.hours || []
                      } : undefined
                    },
                    bidding: {
                      strategy: wizardData.bidStrategy === 'lowest_cost' ? 'maximize_conversions' :
                               wizardData.bidStrategy === 'cost_cap' ? 'target_cpa' :
                               wizardData.bidStrategy === 'bid_cap' ? 'manual_cpc' : 'maximize_conversions',
                      target_cpa: wizardData.budget ? wizardData.budget / 100 : 50
                    },
                    // Additional fields
                    ad_format: wizardData.adFormat,
                    devices: wizardData.devices,
                    headlines: wizardData.headlines?.filter((h: string) => h.trim()),
                    descriptions: wizardData.descriptions?.filter((d: string) => d.trim()),
                    call_to_action: wizardData.callToAction
                  };

                  const response = await axios.post('/api/campaigns', campaignPayload, {
                    headers: {
                      'Authorization': `Bearer ${token}`,
                      'Content-Type': 'application/json'
                    }
                  });

                  if (response.data.success) {
                    const campaignId = response.data.data._id || response.data.data.id;
                    createdCampaigns.push(response.data.data);

                    // Save creatives to AdCreative model if media was uploaded
                    if ((wizardData.images?.length > 0 || wizardData.videos?.length > 0) && campaignId) {
                      try {
                        const creativePayload = {
                          campaign_id: campaignId,
                          name: `${wizardData.name || 'Campaign'} - Creative Set`,
                          type: wizardData.videos?.length > 0 ? 'video' :
                                wizardData.adFormat === 'carousel' ? 'carousel' : 'image',
                          format: wizardData.adFormat || 'single_image',
                          content: {
                            headline: wizardData.headlines?.[0] || '',
                            headlines: wizardData.headlines?.filter((h: string) => h?.trim()) || [],
                            description: wizardData.descriptions?.[0] || '',
                            descriptions: wizardData.descriptions?.filter((d: string) => d?.trim()) || [],
                            call_to_action: wizardData.callToAction || 'learn_more'
                          },
                          images: wizardData.images?.map((img: any) => ({
                            url: img.url,
                            file_id: img.id,
                            width: img.width,
                            height: img.height,
                            primary: img.primary || false
                          })) || [],
                          videos: wizardData.videos?.map((vid: any) => ({
                            url: vid.url,
                            file_id: vid.id,
                            thumbnail: vid.thumbnail,
                            duration: vid.duration
                          })) || [],
                          platform: backendPlatform,
                          status: 'active'
                        };

                        await axios.post('/api/creatives', creativePayload, {
                          headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                          }
                        });
                      } catch (creativeError) {
                        console.warn('Failed to save creative, but campaign was created:', creativeError);
                      }
                    }
                  }
                }

                // Reload campaigns to show new ones
                await loadCampaigns();

                setCampaignMessage({
                  type: 'success',
                  text: `Successfully created ${createdCampaigns.length} campaign(s)!`
                });
                setShowCreationWizard(false);

                // Clear message after 5 seconds
                setTimeout(() => setCampaignMessage(null), 5000);

              } catch (error: any) {
                console.error('Campaign creation failed:', error);
                setCampaignMessage({
                  type: 'error',
                  text: error.response?.data?.error || error.message || 'Failed to create campaign'
                });
              } finally {
                setCreatingCampaign(false);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* Campaign Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedCampaignDetails && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowDetailsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-effect rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-700">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 ${getPlatformColor(selectedCampaignDetails.platform)} rounded-lg flex items-center justify-center text-lg`}>
                    {getPlatformIcon(selectedCampaignDetails.platform)}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">{selectedCampaignDetails.name}</h2>
                    <span className={`px-2 py-0.5 text-xs rounded-full border ${getStatusColor(selectedCampaignDetails.status)}`}>
                      {selectedCampaignDetails.status}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 space-y-6">
                {/* Key Metrics */}
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-3">Performance Metrics</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Impressions</p>
                      <p className="text-lg font-semibold text-white">{selectedCampaignDetails.impressions.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Clicks</p>
                      <p className="text-lg font-semibold text-white">{selectedCampaignDetails.clicks.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Conversions</p>
                      <p className="text-lg font-semibold text-white">{selectedCampaignDetails.conversions.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">ROAS</p>
                      <p className={`text-lg font-semibold ${
                        selectedCampaignDetails.roas >= 300 ? 'text-green-400' :
                        selectedCampaignDetails.roas >= 200 ? 'text-yellow-400' : 'text-red-400'
                      }`}>{selectedCampaignDetails.roas}%</p>
                    </div>
                  </div>
                </div>

                {/* Budget & Spend */}
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-3">Budget & Spend</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Daily Budget</p>
                      <p className="text-lg font-semibold text-white">₹{selectedCampaignDetails.budget.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Total Spend</p>
                      <p className="text-lg font-semibold text-orange-400">₹{selectedCampaignDetails.spend.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">CTR</p>
                      <p className="text-lg font-semibold text-white">{selectedCampaignDetails.ctr.toFixed(2)}%</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">CPC</p>
                      <p className="text-lg font-semibold text-white">₹{selectedCampaignDetails.cpc.toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                {/* Campaign Details */}
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-3">Campaign Details</h3>
                  <div className="bg-gray-800/50 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Platform</span>
                      <span className="text-white capitalize">{selectedCampaignDetails.platform}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Objective</span>
                      <span className="text-white capitalize">{selectedCampaignDetails.objective}</span>
                    </div>
                    {selectedCampaignDetails.ageRange && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Age Range</span>
                        <span className="text-white">{selectedCampaignDetails.ageRange}</span>
                      </div>
                    )}
                    {selectedCampaignDetails.locations && selectedCampaignDetails.locations.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Locations</span>
                        <span className="text-white">{selectedCampaignDetails.locations.join(', ')}</span>
                      </div>
                    )}
                    {selectedCampaignDetails.devices && selectedCampaignDetails.devices.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Devices</span>
                        <span className="text-white capitalize">{selectedCampaignDetails.devices.join(', ')}</span>
                      </div>
                    )}
                    {selectedCampaignDetails.audienceSize && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Audience Size</span>
                        <span className="text-white">{selectedCampaignDetails.audienceSize.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-400">Created</span>
                      <span className="text-white">{new Date(selectedCampaignDetails.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Last Updated</span>
                      <span className="text-white">{new Date(selectedCampaignDetails.updatedAt).toLocaleDateString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* AI Prediction if available */}
                {selectedCampaignDetails.predictedPerformance && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-400 mb-3">AI Predictions</h3>
                    <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-blue-400 font-medium">Performance Forecast</span>
                        <span className="text-green-400 text-sm">
                          {Math.round(selectedCampaignDetails.predictedPerformance.confidenceInterval * 100)}% confidence
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-gray-500">Expected CTR</p>
                          <p className="text-lg font-semibold text-white">
                            {selectedCampaignDetails.predictedPerformance.expectedCtr.toFixed(2)}%
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Expected Conversions</p>
                          <p className="text-lg font-semibold text-white">
                            {selectedCampaignDetails.predictedPerformance.expectedConversions}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between p-6 border-t border-gray-700">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setShowDetailsModal(false);
                      handleViewAnalytics(selectedCampaignDetails);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Analytics</span>
                  </button>
                  <button
                    onClick={() => {
                      // Pre-fill wizard with existing campaign data for duplication
                      const campaign = selectedCampaignDetails;
                      const duplicateData = {
                        name: `${campaign.name} (Copy)`,
                        objective: campaign.objective || 'conversions',
                        platform: [campaign.platform?.replace('_ads', '') || 'Facebook'],
                        accountId: campaign.accountId,
                        budgetType: 'daily',
                        budget: campaign.budget || 5000,
                        bidStrategy: 'lowest_cost',
                        startDate: new Date().toISOString().split('T')[0],
                        endDate: '',
                        locations: campaign.locations || ['India'],
                        ageRange: {
                          min: parseInt(campaign.ageRange?.split('-')[0]) || 18,
                          max: parseInt(campaign.ageRange?.split('-')[1]) || 65
                        },
                        gender: 'all',
                        languages: ['English', 'Hindi'],
                        interests: [],
                        behaviors: [],
                        customAudiences: [],
                        lookalikes: [],
                        placements: ['feed', 'stories'],
                        devices: campaign.devices || ['mobile', 'desktop'],
                        adFormat: 'single_image',
                        headlines: [''],
                        descriptions: [''],
                        callToAction: 'learn_more',
                        images: [],
                        videos: []
                      };
                      setDuplicateInitialData(duplicateData);
                      setShowDetailsModal(false);
                      setCampaignMessage({
                        type: 'success',
                        text: `Creating duplicate of "${campaign.name}" - adjust settings as needed`
                      });
                      setTimeout(() => setCampaignMessage(null), 4000);
                      setShowCreationWizard(true);
                    }}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                    title="Create a copy of this campaign"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Duplicate</span>
                  </button>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleToggleCampaign(selectedCampaignDetails.id)}
                    className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                      selectedCampaignDetails.status === 'active'
                        ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {selectedCampaignDetails.status === 'active' ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>Activate</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Campaign Creation Feedback Toast */}
      <AnimatePresence>
        {campaignMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-6 right-6 px-6 py-4 rounded-lg shadow-lg z-50 flex items-center space-x-3 ${
              campaignMessage.type === 'success'
                ? 'bg-green-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {campaignMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span>{campaignMessage.text}</span>
            <button
              onClick={() => setCampaignMessage(null)}
              className="ml-2 text-white/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Campaign Modal */}
      <EditCampaignModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingCampaignId(null);
        }}
        campaignId={editingCampaignId}
        onSave={() => {
          loadCampaigns();
          setCampaignMessage({ type: 'success', text: 'Campaign updated successfully' });
          setTimeout(() => setCampaignMessage(null), 3000);
        }}
      />
    </div>
  );
};

export default EnhancedAdCampaignManager;