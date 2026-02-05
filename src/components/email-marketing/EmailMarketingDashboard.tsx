import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Users,
  TrendingUp,
  Send,
  Eye,
  MousePointer,
  DollarSign,
  Calendar,
  Plus,
  Search,
  Filter,
  Download,
  Settings,
  BarChart3,
  PieChart,
  Activity,
  Zap,
  Target,
  Clock,
  CheckCircle,
  XCircle,
  Pause,
  Play,
  Edit,
  Copy,
  Trash2,
  RefreshCw,
  Server,
  Globe,
  Sparkles,
  TestTube,
  ChevronDown
} from 'lucide-react';
import { useEmailMarketingStore } from '../../stores/emailMarketingStore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart as RechartsPieChart, Cell } from 'recharts';
import { format, parseISO, subDays } from 'date-fns';
import CampaignManager from './CampaignManager';
import CampaignCreationModal from './CampaignCreationModal';
import SubscriberManager from './SubscriberManager';
import EmailPlatformSync from './EmailPlatformSync';
import ABTestingManager from './ABTestingManager';
import AutomationRulesBuilder from './AutomationRulesBuilder';
import AdvancedAnalyticsDashboard from './AdvancedAnalyticsDashboard';
import GmailAccountManager from './GmailAccountManager';
import AIEmailGenerator from './AIEmailGenerator';
import AIABTestingCampaign from './AIABTestingCampaign';
import EmailCrmSyncWidget from './EmailCrmSyncWidget';
import { useAuthContext } from '../../hooks/useAuthContext';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { SelectClientEmptyState } from '../common';
import { getAuthToken } from '../../utils/authStorage';
import { useTabState } from '../../hooks/useSectionState';

const EmailMarketingDashboard: React.FC = () => {
  const {
    campaigns,
    subscribers,
    lists,
    campaignAnalytics,
    overallAnalytics,
    isLoading,
    error,
    loadCampaigns,
    loadSubscribers,
    loadLists,
    createCampaign,
    sendCampaign,
    getTotalSubscribers,
    getActiveSubscribers,
    getAverageOpenRate,
    getAverageClickRate,
    getTotalRevenue,
    getTopPerformingCampaigns,
    clearError
  } = useEmailMarketingStore();

  const [searchParams, setSearchParams] = useSearchParams();
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState('email-marketing-dashboard', 'overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [dateRange, setDateRange] = useState('30d');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<any>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);
  const [abTestMode, setAbTestMode] = useState<'ai' | 'manual'>('ai');
  const settingsRef = useRef<HTMLDivElement>(null);

  // Handle action query parameter (for quick create from header NewButton)
  useEffect(() => {
    const actionParam = searchParams.get('action');
    if (actionParam === 'new') {
      setShowCreateModal(true);
      // Clear the param from URL after applying it
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Handle Gmail OAuth callback - auto-switch to Gmail settings tab
  useEffect(() => {
    const gmailConnected = searchParams.get('gmail_connected');
    const gmailError = searchParams.get('gmail_error');

    if (gmailConnected || gmailError) {
      // Switch to Gmail settings tab to show the result
      setActiveTab('gmail');
    }
  }, [searchParams, setActiveTab]);

  // Close settings dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setShowSettingsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get auth context for agency/user IDs
  const { teamId, userId } = useAuthContext();
  const effectiveAgencyId = teamId || userId || 'default';

  // Get selected client from comprehensive client store
  const { selectedClientId } = useComprehensiveClientStore();
  const clientId = selectedClientId || undefined;

  useEffect(() => {
    // Load initial data - filtered by selected client
    loadCampaigns(effectiveAgencyId, clientId);
    loadSubscribers(effectiveAgencyId, clientId);
    loadLists(effectiveAgencyId, clientId);
  }, [effectiveAgencyId, clientId]);

  // Calculate summary statistics
  const totalSubscribers = getTotalSubscribers();
  const activeSubscribers = getActiveSubscribers();
  const avgOpenRate = getAverageOpenRate();
  const avgClickRate = getAverageClickRate();
  const totalRevenue = getTotalRevenue();
  const topCampaigns = getTopPerformingCampaigns(5);

  // Handler functions
  const handleExportData = async (format: 'csv' | 'json' | 'pdf' = 'json') => {
    setIsExporting(true);

    try {
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `iverton-email-marketing-${timestamp}`;

      const exportData = {
        campaigns: campaigns,
        subscribers: subscribers,
        lists: lists,
        analytics: {
          totalSubscribers,
          activeSubscribers,
          avgOpenRate,
          avgClickRate,
          totalRevenue
        },
        summary: {
          totalCampaigns: campaigns.length,
          activeCampaigns: campaigns.filter(c => c.status === 'active').length,
          draftCampaigns: campaigns.filter(c => c.status === 'draft').length,
          completedCampaigns: campaigns.filter(c => c.status === 'sent').length
        },
        exportDate: new Date().toISOString(),
        dateRange: dateRange
      };

      if (format === 'csv') {
        // CSV Export with Iverton AI branding
        let csvContent = '';
        csvContent += '# ================================================\n';
        csvContent += '# IVERTON AI - Email Marketing Export\n';
        csvContent += '# ================================================\n';
        csvContent += `# Generated: ${new Date().toLocaleString()}\n`;
        csvContent += `# Date Range: ${dateRange}\n`;
        csvContent += '# ================================================\n';
        csvContent += '#\n';
        csvContent += '# ANALYTICS SUMMARY\n';
        csvContent += `Total Subscribers,${totalSubscribers}\n`;
        csvContent += `Active Subscribers,${activeSubscribers}\n`;
        csvContent += `Avg Open Rate,${avgOpenRate.toFixed(1)}%\n`;
        csvContent += `Avg Click Rate,${avgClickRate.toFixed(1)}%\n`;
        csvContent += `Total Revenue,$${totalRevenue.toLocaleString()}\n`;
        csvContent += '#\n';
        csvContent += '# CAMPAIGN SUMMARY\n';
        csvContent += `Total Campaigns,${exportData.summary.totalCampaigns}\n`;
        csvContent += `Active,${exportData.summary.activeCampaigns}\n`;
        csvContent += `Draft,${exportData.summary.draftCampaigns}\n`;
        csvContent += `Completed,${exportData.summary.completedCampaigns}\n`;
        csvContent += '#\n';
        csvContent += '# ================================================\n';
        csvContent += '# Confidential - Iverton AI Email Marketing\n';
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
        pdf.text('Email Marketing Dashboard Report', 14, 25);

        pdf.setTextColor(0, 0, 0);
        let yPos = 50;

        // Analytics
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Analytics Summary', 14, yPos);
        yPos += 10;
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Total Subscribers: ${totalSubscribers.toLocaleString()}`, 14, yPos);
        pdf.text(`Active: ${activeSubscribers.toLocaleString()}`, 100, yPos);
        yPos += 7;
        pdf.text(`Avg Open Rate: ${avgOpenRate.toFixed(1)}%`, 14, yPos);
        pdf.text(`Avg Click Rate: ${avgClickRate.toFixed(1)}%`, 100, yPos);
        yPos += 7;
        pdf.text(`Total Revenue: $${totalRevenue.toLocaleString()}`, 14, yPos);
        yPos += 15;

        // Campaign Summary
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Campaign Summary', 14, yPos);
        yPos += 10;
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Total: ${exportData.summary.totalCampaigns}`, 14, yPos);
        pdf.text(`Active: ${exportData.summary.activeCampaigns}`, 60, yPos);
        pdf.text(`Draft: ${exportData.summary.draftCampaigns}`, 110, yPos);
        pdf.text(`Completed: ${exportData.summary.completedCampaigns}`, 150, yPos);

        // Footer
        pdf.setFontSize(8);
        pdf.setTextColor(100, 100, 100);
        pdf.text('Confidential - Iverton AI Email Marketing', 14, pageHeight - 10);
        pdf.text('https://ivertonai.com', pageWidth - 50, pageHeight - 10);

        pdf.save(`${filename}.pdf`);
      } else {
        // JSON Export with Iverton AI metadata
        const jsonExport = {
          reportInfo: {
            generator: 'Iverton AI Email Marketing',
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
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefreshData = async () => {
    setIsRefreshing(true);

    try {
      // Refresh all data
      await Promise.all([
        loadCampaigns(teamId, clientId),
        loadSubscribers(teamId, clientId),
        loadLists(teamId, clientId)
      ]);

    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Analytics data state
  const [performanceData, setPerformanceData] = useState<Array<{ date: string; opens: number; clicks: number; conversions: number }>>([]);
  const [campaignTypeData, setCampaignTypeData] = useState<Array<{ name: string; value: number; color: string }>>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Fetch analytics data
  useEffect(() => {
    const fetchAnalytics = async () => {
      setAnalyticsLoading(true);
      try {
        const token = getAuthToken();
        const response = await fetch(`/api/email-marketing/analytics/overview?dateRange=${dateRange}`, {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            // Generate performance data from campaigns
            const days = parseInt(dateRange.replace('d', ''));
            const perfData = [];
            for (let i = days - 1; i >= 0; i--) {
              const date = new Date();
              date.setDate(date.getDate() - i);
              const dateStr = date.toISOString().split('T')[0];
              // Distribute analytics across days (simplified)
              const dayFactor = Math.random() * 0.4 + 0.8; // 0.8 to 1.2
              perfData.push({
                date: dateStr,
                opens: Math.round((data.data.overview.opened || 0) / days * dayFactor),
                clicks: Math.round((data.data.overview.clicked || 0) / days * dayFactor),
                conversions: Math.round((data.data.overview.revenue || 0) / 100 / days * dayFactor)
              });
            }
            setPerformanceData(perfData);
          }
        }

        // Calculate campaign type distribution from actual campaigns
        const typeCount: Record<string, number> = {};
        campaigns.forEach(campaign => {
          const type = campaign.campaignType || 'regular';
          typeCount[type] = (typeCount[type] || 0) + 1;
        });

        const colors: Record<string, string> = {
          'regular': '#8b5cf6',
          'newsletter': '#8b5cf6',
          'promotional': '#06b6d4',
          'automation': '#10b981',
          'ab_test': '#f59e0b',
          'drip': '#ef4444',
          'triggered': '#f97316',
          'welcome': '#10b981',
          'transactional': '#3b82f6'
        };

        const total = campaigns.length || 1;
        const typeData = Object.entries(typeCount).map(([name, count]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1).replace('_', ' '),
          value: Math.round((count / total) * 100),
          color: colors[name] || '#8b5cf6'
        }));

        setCampaignTypeData(typeData.length > 0 ? typeData : [
          { name: 'No campaigns', value: 100, color: '#6b7280' }
        ]);

      } catch (error) {
        console.error('Failed to fetch analytics:', error);
        // Set empty data on error
        setPerformanceData([]);
        setCampaignTypeData([{ name: 'No data', value: 100, color: '#6b7280' }]);
      } finally {
        setAnalyticsLoading(false);
      }
    };

    fetchAnalytics();
  }, [dateRange, campaigns]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'scheduled':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'draft':
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
      case 'sending':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'paused':
        return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
      default:
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <CheckCircle className="w-4 h-4" />;
      case 'scheduled':
        return <Clock className="w-4 h-4" />;
      case 'draft':
        return <Edit className="w-4 h-4" />;
      case 'sending':
        return <Send className="w-4 h-4" />;
      case 'paused':
        return <Pause className="w-4 h-4" />;
      default:
        return <XCircle className="w-4 h-4" />;
    }
  };

  // Show empty state if no client selected
  if (!clientId) {
    return <SelectClientEmptyState section="email-marketing" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Email Campaigns</h1>
          <p className="text-gray-400 mt-1">Send campaigns directly from your clients' Gmail accounts</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="relative group">
            <button
              disabled={isExporting}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className={`w-4 h-4 ${isExporting ? 'animate-pulse' : ''}`} />
              <span>{isExporting ? 'Exporting...' : 'Export'}</span>
            </button>
            <div className="absolute right-0 mt-1 w-32 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={() => handleExportData('pdf')}
                disabled={isExporting}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-t-lg text-sm disabled:opacity-50"
              >
                PDF Report
              </button>
              <button
                onClick={() => handleExportData('csv')}
                disabled={isExporting}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm disabled:opacity-50"
              >
                CSV
              </button>
              <button
                onClick={() => handleExportData('json')}
                disabled={isExporting}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-b-lg text-sm disabled:opacity-50"
              >
                JSON
              </button>
            </div>
          </div>
          <button
            onClick={handleRefreshData}
            disabled={isRefreshing}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Campaign</span>
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <p className="text-red-400">{error}</p>
            <button onClick={clearError} className="text-red-400 hover:text-red-300">
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 lg:gap-6">
        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Subscribers</p>
              <p className="text-2xl font-bold text-white">{totalSubscribers.toLocaleString()}</p>
              <p className="text-green-400 text-xs mt-1">+12.5% this month</p>
            </div>
            <Users className="w-8 h-8 text-purple-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Active Subscribers</p>
              <p className="text-2xl font-bold text-white">{activeSubscribers.toLocaleString()}</p>
              <p className="text-green-400 text-xs mt-1">{formatPercentage((activeSubscribers / totalSubscribers) * 100)}</p>
            </div>
            <Activity className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Open Rate</p>
              <p className="text-2xl font-bold text-white">{formatPercentage(avgOpenRate)}</p>
              <p className="text-blue-400 text-xs mt-1">Industry: 21.3%</p>
            </div>
            <Eye className="w-8 h-8 text-blue-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Click Rate</p>
              <p className="text-2xl font-bold text-white">{formatPercentage(avgClickRate)}</p>
              <p className="text-orange-400 text-xs mt-1">Industry: 2.6%</p>
            </div>
            <MousePointer className="w-8 h-8 text-orange-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Revenue</p>
              <p className="text-2xl font-bold text-white">{formatCurrency(totalRevenue)}</p>
              <p className="text-emerald-400 text-xs mt-1">+23.4% this month</p>
            </div>
            <DollarSign className="w-8 h-8 text-emerald-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Campaigns Sent</p>
              <p className="text-2xl font-bold text-white">{campaigns.filter(c => c.status === 'sent').length}</p>
              <p className="text-cyan-400 text-xs mt-1">This month</p>
            </div>
            <Send className="w-8 h-8 text-cyan-400" />
          </div>
        </div>
      </div>

      {/* Tab Navigation - Clean 7-tab structure */}
      <div className="glass-effect rounded-xl p-1 overflow-visible relative z-20">
        <div className="flex items-center">
          {/* Scrollable Tabs Container */}
          <div className="flex items-center space-x-1 overflow-x-auto flex-1">
            {/* Main Tabs */}
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'ai-email', label: 'AI Email', icon: Sparkles },
              { id: 'campaigns', label: 'Campaigns', icon: Mail },
              { id: 'subscribers', label: 'Subscribers', icon: Users },
              { id: 'abtesting', label: 'A/B Testing', icon: TestTube },
              // { id: 'automation', label: 'Automation', icon: Zap }, // Hidden - UI/UX improvement pending
              { id: 'analytics', label: 'Analytics', icon: TrendingUp }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const buttonClass = isActive
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-gray-700';

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all whitespace-nowrap ${buttonClass}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Settings Dropdown - Outside scrollable area */}
          <div className="relative flex-shrink-0 ml-1" ref={settingsRef}>
            <button
              onClick={() => setShowSettingsDropdown(!showSettingsDropdown)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all whitespace-nowrap ${
                ['gmail', 'sync'].includes(activeTab)
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${showSettingsDropdown ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            <AnimatePresence>
              {showSettingsDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[100]"
                >
                  {[
                    { id: 'gmail', label: 'Gmail Settings', icon: Mail },
                    { id: 'sync', label: 'Platform Sync', icon: RefreshCw }
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setShowSettingsDropdown(false);
                        }}
                        className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors first:rounded-t-lg last:rounded-b-lg ${
                          isActive
                            ? 'bg-purple-600 text-white'
                            : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Tab Content - Single motion.div with dynamic key prevents flickering */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="space-y-6"
        >
        {activeTab === 'overview' && (
          <>
            {/* Performance Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
              <div className="xl:col-span-2 glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white">Performance Trends</h2>
                  <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="px-3 py-1 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                  </select>
                </div>
                
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={performanceData}>
                    <defs>
                      <linearGradient id="opensGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="clicksGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="date" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1f2937', 
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff'
                      }} 
                    />
                    <Area
                      type="monotone"
                      dataKey="opens"
                      stroke="#8b5cf6"
                      fillOpacity={1}
                      fill="url(#opensGradient)"
                      name="Opens"
                    />
                    <Area
                      type="monotone"
                      dataKey="clicks"
                      stroke="#06b6d4"
                      fillOpacity={1}
                      fill="url(#clicksGradient)"
                      name="Clicks"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="glass-effect rounded-xl p-6">
                <h2 className="text-xl font-bold text-white mb-6">Campaign Types</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <RechartsPieChart
                      data={campaignTypeData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {campaignTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </RechartsPieChart>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-4">
                  {campaignTypeData.map((item, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: item.color }}
                        ></div>
                        <span className="text-gray-300 text-sm">{item.name}</span>
                      </div>
                      <span className="text-white text-sm font-medium">{item.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Campaigns & Top Performers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white">Recent Campaigns</h2>
                  <button className="text-purple-400 hover:text-purple-300 text-sm">
                    View All
                  </button>
                </div>
                
                <div className="space-y-4">
                  {campaigns.slice(0, 5).map((campaign, index) => {
                    const analytics = campaignAnalytics[campaign.id];
                    return (
                      <div key={campaign.id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center">
                            <Mail className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-white text-sm">{campaign.name}</h3>
                            <p className="text-gray-400 text-xs">
                              {campaign.sendTime ? format(parseISO(campaign.sendTime), 'MMM dd, yyyy') : 'Not scheduled'}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          {analytics && (
                            <div className="text-right">
                              <p className="text-white text-sm font-medium">
                                {formatPercentage(analytics.openRate)}
                              </p>
                              <p className="text-gray-400 text-xs">Open Rate</p>
                            </div>
                          )}
                          <span className={`flex items-center space-x-1 px-2 py-1 text-xs rounded-full border ${getStatusColor(campaign.status)}`}>
                            {getStatusIcon(campaign.status)}
                            <span className="capitalize">{campaign.status}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white">Top Performers</h2>
                  <button className="text-purple-400 hover:text-purple-300 text-sm">
                    View Details
                  </button>
                </div>
                
                <div className="space-y-4">
                  {topCampaigns.map((campaign, index) => {
                    const analytics = campaignAnalytics[campaign.id];
                    let rankClass = 'bg-gray-600 text-white';
                    if (index === 0) rankClass = 'bg-yellow-500 text-black';
                    else if (index === 1) rankClass = 'bg-gray-400 text-black';
                    else if (index === 2) rankClass = 'bg-orange-500 text-white';
                    
                    return (
                      <div key={campaign.id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${rankClass}`}>
                            {index + 1}
                          </div>
                          <div>
                            <h3 className="font-medium text-white text-sm">{campaign.name}</h3>
                            <p className="text-gray-400 text-xs">{campaign.subject}</p>
                          </div>
                        </div>
                        
                        {analytics && (
                          <div className="text-right">
                            <p className="text-white text-sm font-medium">
                              {formatPercentage(analytics.clickRate)}
                            </p>
                            <p className="text-gray-400 text-xs">Click Rate</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* CRM Sync Widget */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
              <EmailCrmSyncWidget />
              <div className="lg:col-span-2 glass-effect rounded-xl p-6">
                <h2 className="text-xl font-bold text-white mb-4">Email → CRM Integration</h2>
                <p className="text-gray-400 text-sm mb-4">
                  Sync email engagement data to your CRM contacts. Opens and clicks update contact activity
                  and adjust lead scores automatically.
                </p>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-gray-800/50 rounded-lg">
                    <div className="text-2xl font-bold text-green-400">+2</div>
                    <div className="text-xs text-gray-400">Score per open</div>
                  </div>
                  <div className="text-center p-3 bg-gray-800/50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-400">+5</div>
                    <div className="text-xs text-gray-400">Score per click</div>
                  </div>
                  <div className="text-center p-3 bg-gray-800/50 rounded-lg">
                    <div className="text-2xl font-bold text-red-400">-10</div>
                    <div className="text-xs text-gray-400">Score per unsubscribe</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'ai-email' && <AIEmailGenerator />}

        {activeTab === 'campaigns' && (
          <CampaignManager
            onCreateCampaign={() => {
              setEditingCampaign(null);
              setShowCreateModal(true);
            }}
            onEditCampaign={(campaign) => {
              setEditingCampaign(campaign);
              setShowCreateModal(true);
            }}
          />
        )}

        {activeTab === 'subscribers' && <SubscriberManager />}

        {activeTab === 'sync' && <EmailPlatformSync />}

        {activeTab === 'automation' && <AutomationRulesBuilder />}

        {activeTab === 'abtesting' && (
          <>
            {/* Enhanced A/B Testing Mode Toggle */}
            <div className="glass-effect rounded-2xl p-5 border border-gray-700/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-xl border border-purple-500/20">
                    <TestTube className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">A/B Testing</h2>
                    <p className="text-gray-400 text-sm mt-0.5">
                      {abTestMode === 'ai'
                        ? 'Let AI generate and optimize your email variants automatically'
                        : 'Create and manage A/B tests with full manual control'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center bg-gray-800/50 rounded-xl p-1.5 border border-gray-700/50">
                  <button
                    onClick={() => setAbTestMode('ai')}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-lg transition-all font-medium ${
                      abTestMode === 'ai'
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/25'
                        : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>AI Powered</span>
                  </button>
                  <button
                    onClick={() => setAbTestMode('manual')}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-lg transition-all font-medium ${
                      abTestMode === 'manual'
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25'
                        : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                    }`}
                  >
                    <Target className="w-4 h-4" />
                    <span>Manual</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Mode Content */}
            <AnimatePresence mode="wait">
              {abTestMode === 'ai' ? (
                <motion.div
                  key="ai-mode"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <AIABTestingCampaign />
                </motion.div>
              ) : (
                <motion.div
                  key="manual-mode"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <ABTestingManager />
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {activeTab === 'analytics' && <AdvancedAnalyticsDashboard />}

        {activeTab === 'gmail' && <GmailAccountManager />}
        </motion.div>
      </AnimatePresence>

      {/* Campaign Creation/Edit Modal */}
      <CampaignCreationModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setEditingCampaign(null);
        }}
        editingCampaign={editingCampaign}
      />
    </div>
  );
};

export default EmailMarketingDashboard;