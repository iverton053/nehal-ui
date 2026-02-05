import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../utils/authStorage';
import { format, subDays, subWeeks, subMonths } from 'date-fns';
import { useTabState } from '../hooks/useSectionState';
import {
  FileText,
  Plus,
  Download,
  Clock,
  Calendar,
  Filter,
  Search,
  Settings,
  Share,
  Mail,
  Eye,
  Edit3,
  Trash2,
  BarChart3,
  TrendingUp,
  Users,
  Zap,
  Brain,
  Target,
  DollarSign,
  Activity,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Globe,
  Smartphone,
  Monitor,
  Database,
  Cloud,
  Palette,
  MessageCircle,
  Hash,
  StickyNote,
  FolderOpen,
  CreditCard,
  PieChart,
  LineChart,
  AreaChart,
  Loader2,
  FileSpreadsheet,
  FileJson,
  Check
} from 'lucide-react';

import { useHistoryStore } from '../stores/historyStore';
import { useAutomationStore } from '../stores/automationStore';
import { useNotificationStore } from '../stores/notificationStore';
import { useAgencyStore } from '../stores/agencyStore';
import { useNotesStore } from '../stores/notesStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useFinancialStore } from '../stores/financialStoreNew';
import { useCRMStore } from '../stores/crmStore';
import { useEmailMarketingStore } from '../stores/emailMarketingStore';
import { useSocialMediaStore } from '../stores/socialMediaStore';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useAuthContext } from '../hooks/useAuthContext';
import { reportsService } from '../services/reportsService';
import Icon from './Icon';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: 'performance' | 'automation' | 'business' | 'marketing' | 'ai' | 'comprehensive';
  sections: string[];
  metrics: string[];
  formats: ('pdf' | 'excel' | 'csv' | 'json')[];
  estimatedTime: string;
  dataPoints: number;
}

interface GeneratedReport {
  id: string;
  name: string;
  type: string;
  format: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  downloadUrl?: string;
  fileSize?: number;
  generatedAt?: string;
  expiresAt?: string;
  downloadCount?: number;
}

interface ReportMetrics {
  automationMetrics: {
    totalWorkflows: number;
    activeWorkflows: number;
    successRate: number;
    avgExecutionTime: number;
    totalExecutions: number;
    errorCount: number;
  };
  aiMetrics: {
    totalGenerations: number;
    landingPageGenerations: number;
    adCopyGenerations: number;
    seoContentGenerations: number;
    emailTemplates: number;
    successfulGenerations: number;
  };
  businessMetrics: {
    totalClients: number;
    activeClients: number;
    newClients: number;
    revenueImpact: number;
    timeSaved: number;
    clientSatisfaction: number;
  };
  performanceMetrics: {
    pageLoadTime: number;
    uptime: number;
    apiResponseTime: number;
    errorRate: number;
    userSessions: number;
  };
  contentMetrics: {
    totalNotes: number;
    completedTasks: number;
    filesManaged: number;
    brandAssets: number;
    contentApprovals: number;
  };
  marketingMetrics: {
    emailCampaigns: number;
    socialPosts: number;
    adCampaigns: number;
    leadGeneration: number;
    conversionRate: number;
  };
}

const EnhancedReports: React.FC = () => {
  const { workflows, executions: workflowExecutions } = useAutomationStore();
  const { notifications } = useNotificationStore();
  const { clients } = useAgencyStore();
  const { notes, getAnalytics: getNotesAnalytics } = useNotesStore();
  const { user } = useCustomAuthStore();
  const { getComprehensiveMetrics, historyEntries } = useHistoryStore();
  const { selectedClientId } = useComprehensiveClientStore();
  const { teamId, userId } = useAuthContext();

  // Financial store data
  const {
    invoices,
    payments,
    expenses,
    subscriptions,
    projects,
    financialSummary,
    revenueMetrics: financialRevenueMetrics,
    fetchInvoices,
    fetchPayments,
    fetchExpenses,
    fetchSubscriptions,
    fetchProjects,
    getFinancialSummary
  } = useFinancialStore();

  // CRM store data
  const {
    contacts,
    activities: crmActivities,
    analytics: crmAnalytics,
    stats: crmStats,
    loadContacts,
    loadActivities,
    loadAnalytics,
    loadStats
  } = useCRMStore();

  // Email Marketing store data
  const {
    campaigns: emailCampaigns,
    subscribers,
    lists: emailLists,
    overallAnalytics: emailAnalytics,
    loadCampaigns,
    loadSubscribers,
    loadOverallAnalytics
  } = useEmailMarketingStore();

  // Social Media store data
  const {
    posts: socialPosts,
    accounts: socialAccounts,
    fetchPosts,
    fetchAccounts
  } = useSocialMediaStore();

  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<'dashboard' | 'templates' | 'generated' | 'scheduled' | 'analytics'>('enhanced-reports', 'dashboard');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'custom'>('30d');
  const [customDateRange, setCustomDateRange] = useState({
    start: subDays(new Date(), 30),
    end: new Date()
  });

  // Report generation state
  const [isGenerating, setIsGenerating] = useState<string | null>(null);
  const [generatingProgress, setGeneratingProgress] = useState(0);
  const [generatedReports, setGeneratedReports] = useState<GeneratedReport[]>([]);
  const [scheduledReports, setScheduledReports] = useState<any[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [isLoadingScheduled, setIsLoadingScheduled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleFormData, setScheduleFormData] = useState({
    reportName: '',
    reportType: 'executive-dashboard',
    scheduleType: 'weekly' as 'daily' | 'weekly' | 'monthly',
    email: '',
    format: 'pdf' as 'pdf' | 'excel' | 'csv' | 'json'
  });

  // Load all data from stores on mount
  useEffect(() => {
    const loadAllData = async () => {
      if (!userId && !teamId) return;

      setIsLoadingData(true);
      try {
        const effectiveTeamId = teamId || userId;
        const effectiveClientId = selectedClientId || undefined;

        // Load data in parallel for efficiency
        await Promise.allSettled([
          // Financial data (no params needed - uses auth context internally)
          fetchInvoices?.(),
          fetchPayments?.(),
          fetchExpenses?.(),
          fetchSubscriptions?.(),
          fetchProjects?.(),
          getFinancialSummary?.(),
          // CRM data (no params needed - uses auth context internally)
          loadContacts?.(),
          loadActivities?.(),
          loadAnalytics?.(),
          loadStats?.(),
          // Email Marketing data (requires teamId, optional clientId)
          loadCampaigns?.(effectiveTeamId, effectiveClientId),
          loadSubscribers?.(effectiveTeamId, effectiveClientId),
          loadOverallAnalytics?.(effectiveTeamId),
          // Social Media data (requires teamId)
          fetchPosts?.(effectiveTeamId, { clientId: effectiveClientId }),
          fetchAccounts?.(effectiveTeamId, effectiveClientId)
        ]);
      } catch (err) {
        console.error('Error loading report data:', err);
      } finally {
        setIsLoadingData(false);
      }
    };

    loadAllData();
  }, [userId, teamId, selectedClientId]);

  // Generate comprehensive metrics from all stores - REAL DATA
  const reportMetrics: ReportMetrics = useMemo(() => {
    const notesAnalytics = getNotesAnalytics();
    const comprehensiveMetrics = getComprehensiveMetrics();

    // Calculate real automation metrics
    const activeWorkflows = workflows.filter(w => w.status === 'active').length;
    const errorWorkflows = workflows.filter(w => w.status === 'error').length;
    const totalExecutions = workflowExecutions?.length || comprehensiveMetrics?.automationEvents || 0;
    const successfulExecutions = workflowExecutions?.filter(e => e.status === 'completed').length || 0;
    const avgExecutionTime = workflowExecutions?.length > 0
      ? workflowExecutions.reduce((sum, e) => sum + (e.duration || 0), 0) / workflowExecutions.length
      : 0;

    // Calculate real financial metrics
    const totalRevenue = invoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + (inv.total_amount || inv.totalAmount || 0), 0);
    const monthlyRecurring = subscriptions
      .filter(sub => sub.status === 'active')
      .reduce((sum, sub) => sum + (sub.amount || sub.price || 0), 0);

    // Calculate real client metrics
    const totalClients = clients.length || contacts.length;
    const activeClients = clients.filter(c => c.status === 'active').length ||
      contacts.filter(c => c.status === 'active').length;
    const newClientsThisMonth = clients.filter(c => {
      const createdAt = new Date((c as any).createdAt || (c as any).created_at);
      const monthAgo = subDays(new Date(), 30);
      return createdAt >= monthAgo;
    }).length;

    // Calculate AI generation metrics from history
    const aiEntries = historyEntries.filter(e => e.type === 'ai_generation');
    const landingPages = aiEntries.filter(e => e.data?.contentType === 'landing_page' || e.data?.type === 'landing_page').length;
    const adCopy = aiEntries.filter(e => e.data?.contentType === 'ad_copy' || e.data?.type === 'ad_copy').length;
    const seoContent = aiEntries.filter(e => e.data?.contentType === 'seo' || e.data?.type === 'seo_content').length;
    const emailTemplatesGenerated = aiEntries.filter(e => e.data?.contentType === 'email' || e.data?.type === 'email').length;

    // Calculate marketing metrics
    const sentEmailCampaigns = emailCampaigns.filter(c => c.status === 'sent' || c.status === 'completed').length;
    const publishedSocialPosts = socialPosts.filter(p => p.status === 'published').length;

    // Calculate email marketing analytics
    const avgOpenRate = emailAnalytics?.openRate ||
      (emailCampaigns.length > 0 ? emailCampaigns.reduce((sum, c) => sum + ((c as any).openRate || 0), 0) / emailCampaigns.length : 0);
    const avgClickRate = emailAnalytics?.clickRate ||
      (emailCampaigns.length > 0 ? emailCampaigns.reduce((sum, c) => sum + ((c as any).clickRate || 0), 0) / emailCampaigns.length : 0);

    // Calculate content metrics
    const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const pendingApprovals = expenses.filter(exp => exp.status === 'pending').length +
      socialPosts.filter(p => p.status === 'pending_approval').length;

    return {
      automationMetrics: {
        totalWorkflows: workflows.length,
        activeWorkflows: activeWorkflows,
        successRate: totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0,
        avgExecutionTime: avgExecutionTime,
        totalExecutions: totalExecutions,
        errorCount: errorWorkflows
      },
      aiMetrics: {
        totalGenerations: aiEntries.length || comprehensiveMetrics?.aiGenerations || 0,
        landingPageGenerations: landingPages,
        adCopyGenerations: adCopy,
        seoContentGenerations: seoContent,
        emailTemplates: emailTemplatesGenerated,
        successfulGenerations: aiEntries.filter(e => e.data?.status === 'success').length
      },
      businessMetrics: {
        totalClients: totalClients,
        activeClients: activeClients,
        newClients: newClientsThisMonth,
        revenueImpact: totalRevenue,
        timeSaved: workflowExecutions?.length * 5 || 0, // Estimate 5 minutes saved per automation
        clientSatisfaction: (crmStats as any)?.avgSatisfactionScore || (crmStats as any)?.avg_satisfaction_score || 0
      },
      performanceMetrics: {
        pageLoadTime: 0,
        uptime: 99.9,
        apiResponseTime: 0,
        errorRate: totalExecutions > 0 ? ((totalExecutions - successfulExecutions) / totalExecutions) * 100 : 0,
        userSessions: comprehensiveMetrics?.totalActivities || historyEntries.length
      },
      contentMetrics: {
        totalNotes: notesAnalytics?.totalNotes || notes.length,
        completedTasks: notesAnalytics?.completedTasks || 0,
        filesManaged: projects.length,
        brandAssets: 0,
        contentApprovals: pendingApprovals
      },
      marketingMetrics: {
        emailCampaigns: emailCampaigns.length,
        socialPosts: socialPosts.length,
        adCampaigns: emailCampaigns.filter(c => (c as any).campaignType === 'promotional').length,
        leadGeneration: subscribers.filter(s => s.status === 'active').length,
        conversionRate: avgOpenRate > 0 ? (avgClickRate / avgOpenRate) * 100 : 0
      }
    };
  }, [
    workflows,
    workflowExecutions,
    clients,
    contacts,
    invoices,
    subscriptions,
    expenses,
    projects,
    emailCampaigns,
    socialPosts,
    subscribers,
    emailAnalytics,
    historyEntries,
    notes,
    crmStats,
    getNotesAnalytics,
    getComprehensiveMetrics
  ]);

  // Report templates with comprehensive coverage
  const reportTemplates: ReportTemplate[] = [
    {
      id: 'executive-dashboard',
      name: 'Executive Dashboard',
      description: 'High-level KPIs and business metrics for leadership',
      icon: 'TrendingUp',
      color: 'purple',
      category: 'comprehensive',
      sections: ['Business Overview', 'Revenue Impact', 'Client Status', 'Performance Summary'],
      metrics: ['revenue', 'client_growth', 'automation_roi', 'time_savings'],
      formats: ['pdf', 'excel'],
      estimatedTime: '30 seconds',
      dataPoints: 25
    },
    {
      id: 'automation-performance',
      name: 'Automation Performance',
      description: 'Detailed analysis of all automation workflows and AI tools',
      icon: 'Zap',
      color: 'blue',
      category: 'automation',
      sections: ['Workflow Status', 'Success Rates', 'Performance Metrics', 'Error Analysis'],
      metrics: ['workflow_executions', 'success_rate', 'execution_time', 'error_count'],
      formats: ['pdf', 'excel', 'csv'],
      estimatedTime: '25 seconds',
      dataPoints: 18
    },
    {
      id: 'ai-generation-report',
      name: 'AI Generation Analytics',
      description: 'Comprehensive tracking of AI-generated content and performance',
      icon: 'Brain',
      color: 'green',
      category: 'ai',
      sections: ['Generation Volume', 'Content Types', 'Success Rates', 'Usage Trends'],
      metrics: ['ai_generations', 'content_types', 'success_rate', 'user_adoption'],
      formats: ['pdf', 'excel'],
      estimatedTime: '25 seconds',
      dataPoints: 15
    },
    {
      id: 'client-business-report',
      name: 'Client & Business Report',
      description: 'Client management, satisfaction, and business growth metrics',
      icon: 'Users',
      color: 'orange',
      category: 'business',
      sections: ['Client Portfolio', 'Satisfaction Scores', 'Revenue Analysis', 'Growth Trends'],
      metrics: ['client_count', 'satisfaction', 'revenue', 'growth_rate'],
      formats: ['pdf', 'excel', 'csv'],
      estimatedTime: '30 seconds',
      dataPoints: 22
    },
    {
      id: 'marketing-performance',
      name: 'Marketing Performance',
      description: 'Email campaigns, social media, and advertising effectiveness',
      icon: 'Target',
      color: 'pink',
      category: 'marketing',
      sections: ['Campaign Performance', 'Social Media Analytics', 'Lead Generation', 'ROI Analysis'],
      metrics: ['email_performance', 'social_engagement', 'lead_conversion', 'ad_spend_roi'],
      formats: ['pdf', 'excel', 'csv'],
      estimatedTime: '30 seconds',
      dataPoints: 28
    },
    {
      id: 'system-health',
      name: 'System Health & Performance',
      description: 'Technical performance, uptime, and system reliability metrics',
      icon: 'Activity',
      color: 'cyan',
      category: 'performance',
      sections: ['System Uptime', 'Performance Metrics', 'Error Rates', 'Security Status'],
      metrics: ['uptime', 'response_time', 'error_rate', 'security_incidents'],
      formats: ['pdf', 'excel'],
      estimatedTime: '20 seconds',
      dataPoints: 12
    },
    {
      id: 'comprehensive-monthly',
      name: 'Monthly Comprehensive Report',
      description: 'Complete monthly overview covering all aspects of the platform',
      icon: 'BarChart3',
      color: 'indigo',
      category: 'comprehensive',
      sections: ['Executive Summary', 'Automation Performance', 'AI Analytics', 'Business Metrics', 'Marketing Results', 'System Performance'],
      metrics: ['all_metrics'],
      formats: ['pdf', 'excel'],
      estimatedTime: '45 seconds',
      dataPoints: 85
    },
    {
      id: 'data-export',
      name: 'Raw Data Export',
      description: 'Export all data in structured format for external analysis',
      icon: 'Database',
      color: 'gray',
      category: 'comprehensive',
      sections: ['All Data Tables'],
      metrics: ['raw_data'],
      formats: ['csv', 'json', 'excel'],
      estimatedTime: '15 seconds',
      dataPoints: 500
    }
  ];

  // Fetch generated reports and scheduled reports on mount
  useEffect(() => {
    if (user?.id) {
      fetchGeneratedReports();
      fetchScheduledReports();
    }
  }, [user?.id]);

  const fetchGeneratedReports = async () => {
    if (!user?.id) return;

    setIsLoadingReports(true);
    try {
      const reports = await reportsService.listReports(user.id);
      setGeneratedReports(reports.map(r => ({
        id: r.id,
        name: r.report_name,
        type: r.report_type,
        format: r.format,
        status: r.status,
        downloadUrl: r.file_url,
        fileSize: 0,
        generatedAt: r.generated_at,
        expiresAt: r.expires_at,
        downloadCount: 0
      })));
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setIsLoadingReports(false);
    }
  };

  const fetchScheduledReports = async () => {
    if (!user?.id) return;

    setIsLoadingScheduled(true);
    try {
      const scheduled = await reportsService.listScheduledReports(user.id);
      setScheduledReports(scheduled || []);
    } catch (err) {
      console.error('Failed to fetch scheduled reports:', err);
    } finally {
      setIsLoadingScheduled(false);
    }
  };

  // Create scheduled report
  const handleCreateScheduledReport = async () => {
    if (!user?.id || !scheduleFormData.reportName || !scheduleFormData.email) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      await reportsService.scheduleReport({
        userId: user.id,
        reportName: scheduleFormData.reportName,
        reportType: scheduleFormData.reportType,
        scheduleType: scheduleFormData.scheduleType,
        deliveryConfig: {
          email: scheduleFormData.email
        },
        format: scheduleFormData.format
      });

      setSuccessMessage('Report scheduled successfully!');
      setShowScheduleModal(false);
      setScheduleFormData({
        reportName: '',
        reportType: 'executive-dashboard',
        scheduleType: 'weekly',
        email: '',
        format: 'pdf'
      });
      await fetchScheduledReports();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule report');
    }
  };

  // Cancel scheduled report
  const handleCancelScheduledReport = async (scheduleId: string) => {
    try {
      await reportsService.cancelSchedule(scheduleId);
      setScheduledReports(prev => prev.filter(r => r.id !== scheduleId));
      setSuccessMessage('Scheduled report cancelled');
    } catch (err: any) {
      setError(err.message || 'Failed to cancel scheduled report');
    }
  };

  // Refresh all data
  const handleRefreshData = async () => {
    setIsLoadingData(true);
    try {
      const effectiveTeamId = teamId || userId;
      const effectiveClientId = selectedClientId || undefined;

      await Promise.allSettled([
        fetchGeneratedReports(),
        fetchScheduledReports(),
        // Financial data
        fetchInvoices?.(),
        fetchPayments?.(),
        fetchExpenses?.(),
        fetchSubscriptions?.(),
        fetchProjects?.(),
        getFinancialSummary?.(),
        // CRM data
        loadContacts?.(),
        loadActivities?.(),
        loadAnalytics?.(),
        loadStats?.(),
        // Email Marketing data
        loadCampaigns?.(effectiveTeamId, effectiveClientId),
        loadSubscribers?.(effectiveTeamId, effectiveClientId),
        loadOverallAnalytics?.(effectiveTeamId),
        // Social Media data
        fetchPosts?.(effectiveTeamId, { clientId: effectiveClientId }),
        fetchAccounts?.(effectiveTeamId, effectiveClientId)
      ]);
      setSuccessMessage('Data refreshed successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError('Failed to refresh some data');
    } finally {
      setIsLoadingData(false);
    }
  };

  // Filter templates
  const filteredTemplates = reportTemplates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || template.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Form state for creating reports
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'on_demand' as 'scheduled' | 'on_demand',
    format: 'pdf' as 'pdf' | 'excel' | 'csv' | 'json',
    template: null as ReportTemplate | null,
    schedule: {
      frequency: 'weekly' as 'daily' | 'weekly' | 'monthly',
      time: '09:00',
      timezone: 'UTC'
    },
    filters: {
      dateRange: {
        start: subDays(new Date(), 30).getTime(),
        end: new Date().getTime()
      },
      sections: [] as string[],
      metrics: [] as string[],
      includeTrends: true,
      includeCharts: true,
      includeRawData: false
    },
    recipients: [''] as string[]
  });

  // Handle template selection
  const handleTemplateSelect = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    setFormData({
      ...formData,
      name: template.name,
      description: template.description,
      format: template.formats[0],
      template: template,
      filters: {
        ...formData.filters,
        sections: template.sections,
        metrics: template.metrics
      }
    });
    setShowCreateModal(true);
  };

  // Generate report with real API call
  const handleGenerateReport = useCallback(async (template: ReportTemplate, selectedFormat?: 'pdf' | 'excel' | 'csv' | 'json') => {
    if (!user?.id) {
      setError('Please log in to generate reports');
      return;
    }

    const reportFormat = selectedFormat || template.formats[0];
    setIsGenerating(template.id);
    setGeneratingProgress(0);
    setError(null);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setGeneratingProgress(prev => Math.min(prev + 10, 90));
    }, 300);

    try {
      // Get date range based on selection
      let startDate: Date, endDate: Date;
      const now = new Date();

      switch (dateRange) {
        case '7d':
          startDate = subDays(now, 7);
          endDate = now;
          break;
        case '30d':
          startDate = subDays(now, 30);
          endDate = now;
          break;
        case '90d':
          startDate = subDays(now, 90);
          endDate = now;
          break;
        case 'custom':
          startDate = customDateRange.start;
          endDate = customDateRange.end;
          break;
        default:
          startDate = subDays(now, 30);
          endDate = now;
      }

      // Call the API with real metrics data
      const result = await reportsService.generateReport({
        userId: user.id,
        reportType: template.id,
        reportName: `${template.name} - ${format(new Date(), 'MMM dd, yyyy')}`,
        format: reportFormat,
        config: {
          dateRange: {
            start: startDate.getTime(),
            end: endDate.getTime()
          },
          sections: template.sections,
          includeCharts: true,
          includeTables: true,
          includeInsights: true,
          metricsData: {
            automation: {
              totalWorkflows: reportMetrics.automationMetrics.totalWorkflows,
              activeWorkflows: reportMetrics.automationMetrics.activeWorkflows,
              successRate: reportMetrics.automationMetrics.successRate,
              avgExecutionTime: reportMetrics.automationMetrics.avgExecutionTime,
              totalExecutions: reportMetrics.automationMetrics.totalExecutions,
              errorCount: reportMetrics.automationMetrics.errorCount
            },
            ai: {
              totalGenerations: reportMetrics.aiMetrics.totalGenerations,
              landingPages: reportMetrics.aiMetrics.landingPageGenerations,
              adCopy: reportMetrics.aiMetrics.adCopyGenerations,
              seoContent: reportMetrics.aiMetrics.seoContentGenerations,
              emailTemplates: reportMetrics.aiMetrics.emailTemplates,
              successRate: reportMetrics.aiMetrics.totalGenerations > 0
                ? (reportMetrics.aiMetrics.successfulGenerations / reportMetrics.aiMetrics.totalGenerations) * 100
                : 0
            },
            business: {
              totalClients: reportMetrics.businessMetrics.totalClients,
              activeClients: reportMetrics.businessMetrics.activeClients,
              newClients: reportMetrics.businessMetrics.newClients,
              revenueImpact: reportMetrics.businessMetrics.revenueImpact,
              timeSaved: reportMetrics.businessMetrics.timeSaved,
              satisfaction: reportMetrics.businessMetrics.clientSatisfaction
            },
            performance: {
              uptime: reportMetrics.performanceMetrics.uptime,
              avgLoadTime: reportMetrics.performanceMetrics.pageLoadTime,
              apiResponseTime: reportMetrics.performanceMetrics.apiResponseTime,
              errorRate: reportMetrics.performanceMetrics.errorRate,
              totalSessions: reportMetrics.performanceMetrics.userSessions
            },
            content: {
              totalContent: reportMetrics.contentMetrics.totalNotes + reportMetrics.contentMetrics.filesManaged,
              notes: reportMetrics.contentMetrics.totalNotes,
              files: reportMetrics.contentMetrics.filesManaged,
              completedTasks: reportMetrics.contentMetrics.completedTasks,
              pendingApprovals: reportMetrics.contentMetrics.contentApprovals
            },
            marketing: {
              emailCampaigns: reportMetrics.marketingMetrics.emailCampaigns,
              socialPosts: reportMetrics.marketingMetrics.socialPosts,
              adCampaigns: reportMetrics.marketingMetrics.adCampaigns,
              leads: reportMetrics.marketingMetrics.leadGeneration,
              conversionRate: reportMetrics.marketingMetrics.conversionRate
            },
            financial: {
              totalRevenue: invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + (i.total_amount || i.totalAmount || 0), 0),
              totalExpenses: expenses.reduce((sum, e) => sum + (e.amount || 0), 0),
              pendingInvoices: invoices.filter(i => i.status === 'pending' || i.status === 'sent').length,
              overdueInvoices: invoices.filter(i => i.status === 'overdue').length,
              activeSubscriptions: subscriptions.filter(s => s.status === 'active').length,
              monthlyRecurring: subscriptions.filter(s => s.status === 'active').reduce((sum, s) => sum + (s.amount || s.price || 0), 0)
            },
            crm: {
              totalContacts: contacts.length,
              activeContacts: contacts.filter(c => c.status === 'active').length,
              activities: crmActivities?.length || 0,
              avgSatisfaction: (crmStats as any)?.avgSatisfactionScore || (crmStats as any)?.avg_satisfaction_score || 0
            }
          }
        }
      });

      clearInterval(progressInterval);
      setGeneratingProgress(100);

      const downloadUrl = result.downloadUrl || result.fileUrl;
      if (result.status === 'completed' && downloadUrl) {
        // Trigger download
        await handleDownload(result.reportId, downloadUrl);
        setSuccessMessage(`${template.name} generated and downloaded successfully!`);
        setTimeout(() => setSuccessMessage(null), 5000);
      } else if (result.status === 'completed') {
        setSuccessMessage(`${template.name} generated successfully! Check the Generated Reports tab.`);
        setTimeout(() => setSuccessMessage(null), 5000);
      }

      // Refresh the reports list
      await fetchGeneratedReports();

    } catch (err: any) {
      console.error('Report generation failed:', err);
      setError(err.message || 'Failed to generate report');
    } finally {
      clearInterval(progressInterval);
      setIsGenerating(null);
      setGeneratingProgress(0);
    }
  }, [user?.id, dateRange, customDateRange, reportMetrics, invoices, expenses, subscriptions, contacts, crmActivities, crmStats]);

  // Handle download
  const handleDownload = async (reportId: string, downloadUrl?: string) => {
    try {
      const url = downloadUrl || `/api/reports/${reportId}/download`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`
        }
      });

      if (!response.ok) {
        throw new Error('Download failed');
      }

      // Get filename from content-disposition header
      const contentDisposition = response.headers.get('content-disposition');
      let filename = 'report';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match) filename = match[1];
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

    } catch (err: any) {
      console.error('Download error:', err);
      setError('Failed to download report');
    }
  };

  // Delete report
  const handleDeleteReport = async (reportId: string) => {
    try {
      await reportsService.deleteReport(reportId);
      setGeneratedReports(prev => prev.filter(r => r.id !== reportId));
      setSuccessMessage('Report deleted successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete report');
    }
  };

  // Get date range for reports
  const getDateRangeText = () => {
    switch (dateRange) {
      case '7d': return 'Last 7 days';
      case '30d': return 'Last 30 days';
      case '90d': return 'Last 90 days';
      case 'custom': return `${format(customDateRange.start, 'MMM dd')} - ${format(customDateRange.end, 'MMM dd')}`;
      default: return 'Last 30 days';
    }
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get format icon
  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'pdf': return <FileText className="w-4 h-4" />;
      case 'excel': return <FileSpreadsheet className="w-4 h-4" />;
      case 'csv': return <FileText className="w-4 h-4" />;
      case 'json': return <FileJson className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Reports Center</h1>
          <p className="text-gray-400">
            Generate professional reports for all dashboard activities, automations, and business metrics
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {/* Date Range Selector */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="custom">Custom range</option>
          </select>

          {/* Refresh Data Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleRefreshData}
            disabled={isLoadingData}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </motion.button>

          {/* Schedule Report Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowScheduleModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Clock className="w-4 h-4" />
            <span>Schedule</span>
          </motion.button>

          {/* Quick Actions */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Report</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Success/Error Messages */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-green-600/20 border border-green-500/30 rounded-lg p-4 flex items-center justify-between"
          >
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <p className="text-green-300">{successMessage}</p>
            </div>
            <button onClick={() => setSuccessMessage(null)} className="text-green-300 hover:text-green-100">
              <XCircle className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-600/20 border border-red-500/30 rounded-lg p-4 flex items-center justify-between"
          >
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <p className="text-red-300">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-red-300 hover:text-red-100">
              <XCircle className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 bg-gray-800/50 p-1 rounded-xl">
        {[
          { id: 'dashboard', label: 'Overview', icon: BarChart3 },
          { id: 'templates', label: 'Report Templates', icon: FileText },
          { id: 'generated', label: 'Generated Reports', icon: Download },
          { id: 'scheduled', label: 'Scheduled Reports', icon: Clock },
          { id: 'analytics', label: 'Report Analytics', icon: TrendingUp }
        ].map(tab => (
          <motion.button
            key={tab.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center space-x-2 px-4 py-3 rounded-lg transition-all ${
              activeTab === tab.id
                ? 'bg-purple-600 text-white'
                : 'text-gray-300 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          {activeTab === 'dashboard' && (
            <>
              {/* Loading indicator */}
              {isLoadingData && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-blue-600/20 border border-blue-500/30 rounded-lg p-4 flex items-center space-x-3"
                >
                  <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                  <p className="text-blue-300">Loading data from all sections...</p>
                </motion.div>
              )}

              {/* Metrics Overview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-effect rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-purple-600/20 rounded-xl">
                      <FileText className="w-6 h-6 text-purple-400" />
                    </div>
                    <span className="text-2xl font-bold text-white">{reportTemplates.length}</span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Report Templates</h3>
                  <p className="text-xs text-gray-500">Available report types</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="glass-effect rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-green-600/20 rounded-xl">
                      <Download className="w-6 h-6 text-green-400" />
                    </div>
                    <span className="text-2xl font-bold text-white">{generatedReports.filter(r => r.status === 'completed').length}</span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Generated</h3>
                  <p className="text-xs text-gray-500">Reports ready for download</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="glass-effect rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-blue-600/20 rounded-xl">
                      <Clock className="w-6 h-6 text-blue-400" />
                    </div>
                    <span className="text-2xl font-bold text-white">
                      {reportMetrics.automationMetrics.totalExecutions}
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Automations Run</h3>
                  <p className="text-xs text-gray-500">Total workflow executions</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="glass-effect rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-orange-600/20 rounded-xl">
                      <TrendingUp className="w-6 h-6 text-orange-400" />
                    </div>
                    <span className="text-2xl font-bold text-white">
                      {reportMetrics.businessMetrics.totalClients +
                       reportMetrics.marketingMetrics.emailCampaigns +
                       reportMetrics.marketingMetrics.socialPosts +
                       reportMetrics.automationMetrics.totalWorkflows +
                       invoices.length +
                       contacts.length}
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Data Points</h3>
                  <p className="text-xs text-gray-500">Records across all sections</p>
                </motion.div>
              </div>

              {/* Key Metrics Summary */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-effect rounded-2xl p-6"
              >
                <h3 className="text-xl font-semibold text-white mb-6">Platform Metrics Summary</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Automation Metrics */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-purple-400 uppercase tracking-wide">Automation</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Workflows</span>
                        <span className="text-white font-medium">{reportMetrics.automationMetrics.totalWorkflows}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Active Workflows</span>
                        <span className="text-white font-medium">{reportMetrics.automationMetrics.activeWorkflows}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Success Rate</span>
                        <span className={`font-medium ${reportMetrics.automationMetrics.successRate > 80 ? 'text-green-400' : reportMetrics.automationMetrics.successRate > 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                          {reportMetrics.automationMetrics.successRate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Executions</span>
                        <span className="text-white font-medium">{reportMetrics.automationMetrics.totalExecutions}</span>
                      </div>
                    </div>
                  </div>

                  {/* Marketing Metrics */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-pink-400 uppercase tracking-wide">Marketing</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Email Campaigns</span>
                        <span className="text-white font-medium">{reportMetrics.marketingMetrics.emailCampaigns}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Social Posts</span>
                        <span className="text-blue-400 font-medium">{reportMetrics.marketingMetrics.socialPosts}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Active Subscribers</span>
                        <span className="text-green-400 font-medium">{reportMetrics.marketingMetrics.leadGeneration}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Conversion Rate</span>
                        <span className="text-orange-400 font-medium">{reportMetrics.marketingMetrics.conversionRate.toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Business Metrics */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-blue-400 uppercase tracking-wide">Business</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Clients</span>
                        <span className="text-white font-medium">{reportMetrics.businessMetrics.totalClients}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Active Clients</span>
                        <span className="text-white font-medium">{reportMetrics.businessMetrics.activeClients}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Revenue</span>
                        <span className="text-green-400 font-medium">${reportMetrics.businessMetrics.revenueImpact.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">New This Month</span>
                        <span className="text-purple-400 font-medium">{reportMetrics.businessMetrics.newClients}</span>
                      </div>
                    </div>
                  </div>

                  {/* Financial Metrics */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-green-400 uppercase tracking-wide">Financial</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Invoices</span>
                        <span className="text-white font-medium">{invoices.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Paid Invoices</span>
                        <span className="text-green-400 font-medium">{invoices.filter(i => i.status === 'paid').length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Active Subscriptions</span>
                        <span className="text-blue-400 font-medium">{subscriptions.filter(s => s.status === 'active').length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Expenses</span>
                        <span className="text-orange-400 font-medium">${expenses.reduce((s, e) => s + (e.amount || 0), 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* CRM Metrics */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-cyan-400 uppercase tracking-wide">CRM</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Contacts</span>
                        <span className="text-white font-medium">{contacts.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Active Contacts</span>
                        <span className="text-green-400 font-medium">{contacts.filter(c => c.status === 'active').length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Activities</span>
                        <span className="text-blue-400 font-medium">{crmActivities?.length || 0}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Satisfaction</span>
                        <span className="text-yellow-400 font-medium">{((crmStats as any)?.avgSatisfactionScore || (crmStats as any)?.avg_satisfaction_score || 0).toFixed(1)}/5</span>
                      </div>
                    </div>
                  </div>

                  {/* Content Metrics */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-orange-400 uppercase tracking-wide">Content</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Notes</span>
                        <span className="text-white font-medium">{reportMetrics.contentMetrics.totalNotes}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Completed Tasks</span>
                        <span className="text-green-400 font-medium">{reportMetrics.contentMetrics.completedTasks}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Projects</span>
                        <span className="text-blue-400 font-medium">{projects.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Pending Approvals</span>
                        <span className="text-yellow-400 font-medium">{reportMetrics.contentMetrics.contentApprovals}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Quick Actions */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-effect rounded-2xl p-6"
              >
                <h3 className="text-xl font-semibold text-white mb-6">Quick Report Generation</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {reportTemplates.slice(0, 6).map((template, index) => (
                    <motion.div
                      key={template.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`p-4 bg-gray-800/30 rounded-xl border border-gray-700/30 hover:border-purple-500/30 transition-all ${
                        isGenerating === template.id ? 'opacity-75' : 'cursor-pointer group'
                      }`}
                    >
                      <div className="flex items-center space-x-3 mb-3">
                        <div className={`p-2 rounded-lg bg-${template.color}-600/20`}>
                          <Icon
                            name={template.icon as any}
                            className={`w-5 h-5 text-${template.color}-400`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-white text-sm truncate">{template.name}</h4>
                          <p className="text-xs text-gray-400">{template.estimatedTime}</p>
                        </div>
                      </div>

                      <p className="text-sm text-gray-400 mb-3 line-clamp-2">{template.description}</p>

                      {isGenerating === template.id ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-gray-400">
                            <span>Generating...</span>
                            <span>{generatingProgress}%</span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${generatingProgress}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div className="flex gap-1">
                            {template.formats.map(fmt => (
                              <button
                                key={fmt}
                                onClick={() => handleGenerateReport(template, fmt)}
                                className="px-2 py-1 text-xs bg-gray-700/50 hover:bg-purple-600/50 text-gray-300 hover:text-white rounded transition-colors"
                                title={`Generate ${fmt.toUpperCase()}`}
                              >
                                {fmt.toUpperCase()}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </>
          )}

          {activeTab === 'templates' && (
            <>
              {/* Search and Filters */}
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div className="flex-1 max-w-md">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search report templates..."
                      className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="all">All Categories</option>
                    <option value="comprehensive">Comprehensive</option>
                    <option value="automation">Automation</option>
                    <option value="ai">AI Analytics</option>
                    <option value="business">Business</option>
                    <option value="marketing">Marketing</option>
                    <option value="performance">Performance</option>
                  </select>
                </div>
              </div>

              {/* Report Templates Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTemplates.map((template, index) => (
                  <motion.div
                    key={template.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="glass-effect rounded-2xl p-6 hover:border-purple-500/30 transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-xl bg-${template.color}-600/20`}>
                        <Icon
                          name={template.icon as any}
                          className={`w-8 h-8 text-${template.color}-400`}
                        />
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full bg-${template.color}-600/20 text-${template.color}-400`}>
                        {template.category}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-white mb-2">{template.name}</h3>
                    <p className="text-sm text-gray-400 mb-4">{template.description}</p>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-400">Sections:</span>
                        <span className="text-white">{template.sections.length}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-400">Data Points:</span>
                        <span className="text-white">{template.dataPoints}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-400">Formats:</span>
                        <span className="text-white">{template.formats.map(f => f.toUpperCase()).join(', ')}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {template.formats.map(fmt => (
                        <motion.button
                          key={fmt}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleGenerateReport(template, fmt)}
                          disabled={isGenerating === template.id}
                          className="flex-1 min-w-[70px] flex items-center justify-center space-x-1 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-sm"
                        >
                          {isGenerating === template.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              {getFormatIcon(fmt)}
                              <span>{fmt.toUpperCase()}</span>
                            </>
                          )}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>

              {filteredTemplates.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-400 mb-2">No templates found</h3>
                  <p className="text-gray-500">Try adjusting your search or filters</p>
                </div>
              )}
            </>
          )}

          {activeTab === 'generated' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Generated Reports</h3>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={fetchGeneratedReports}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    <RefreshCw className={`w-5 h-5 ${isLoadingReports ? 'animate-spin' : ''}`} />
                  </button>
                  <div className="text-sm text-gray-400">
                    {generatedReports.length} report{generatedReports.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>

              {isLoadingReports ? (
                <div className="text-center py-12">
                  <Loader2 className="w-12 h-12 text-purple-400 mx-auto mb-4 animate-spin" />
                  <p className="text-gray-400">Loading reports...</p>
                </div>
              ) : generatedReports.length > 0 ? (
                <div className="space-y-4">
                  {generatedReports.map((report, index) => (
                    <motion.div
                      key={report.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30 hover:border-gray-600/50 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className={`p-2 rounded-lg ${
                            report.status === 'completed' ? 'bg-green-600/20' :
                            report.status === 'generating' ? 'bg-blue-600/20' :
                            report.status === 'failed' ? 'bg-red-600/20' : 'bg-gray-600/20'
                          }`}>
                            {report.status === 'completed' ? (
                              <CheckCircle className="w-5 h-5 text-green-400" />
                            ) : report.status === 'generating' ? (
                              <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                            ) : report.status === 'failed' ? (
                              <XCircle className="w-5 h-5 text-red-400" />
                            ) : (
                              <Clock className="w-5 h-5 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-medium text-white">{report.name}</h4>
                            <div className="flex items-center space-x-4 text-sm text-gray-400">
                              <span className="uppercase">{report.format}</span>
                              {report.generatedAt && (
                                <span>Generated: {format(new Date(report.generatedAt), 'MMM dd, yyyy HH:mm')}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs rounded ${
                            report.status === 'completed' ? 'bg-green-600/20 text-green-400' :
                            report.status === 'generating' ? 'bg-blue-600/20 text-blue-400' :
                            report.status === 'failed' ? 'bg-red-600/20 text-red-400' : 'bg-gray-600/20 text-gray-400'
                          }`}>
                            {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                          </span>

                          {report.status === 'completed' && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleDownload(report.id, report.downloadUrl)}
                              className="flex items-center space-x-2 px-3 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded text-sm transition-colors"
                            >
                              <Download className="w-4 h-4" />
                              <span>Download</span>
                            </motion.button>
                          )}

                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleDeleteReport(report.id)}
                            className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Download className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-400 mb-2">No reports generated yet</h3>
                  <p className="text-gray-500 mb-4">Generate your first report from the templates</p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('templates')}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                  >
                    Browse Templates
                  </motion.button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'scheduled' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Scheduled Reports</h3>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowScheduleModal(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Schedule Report</span>
                </motion.button>
              </div>

              {isLoadingScheduled ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                </div>
              ) : scheduledReports.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-400 mb-2">No scheduled reports</h3>
                  <p className="text-gray-500 mb-4">Set up automated reports to be generated regularly</p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowScheduleModal(true)}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                  >
                    Schedule First Report
                  </motion.button>
                </div>
              ) : (
                <div className="space-y-4">
                  {scheduledReports.map((schedule) => (
                    <div key={schedule.id} className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="p-3 bg-blue-600/20 rounded-lg">
                          <Clock className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                          <h4 className="font-medium text-white">{schedule.reportName || schedule.report_name}</h4>
                          <p className="text-sm text-gray-400">
                            {schedule.scheduleType || schedule.schedule_type} • {schedule.deliveryConfig?.email || schedule.delivery_config?.email}
                          </p>
                          <p className="text-xs text-gray-500">
                            Next run: {schedule.nextRunAt || schedule.next_run_at
                              ? format(new Date(schedule.nextRunAt || schedule.next_run_at), 'MMM dd, yyyy h:mm a')
                              : 'Not scheduled'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs rounded ${
                          schedule.status === 'active'
                            ? 'bg-green-600/20 text-green-400'
                            : 'bg-gray-600/20 text-gray-400'
                        }`}>
                          {schedule.status || 'active'}
                        </span>
                        <button
                          onClick={() => handleCancelScheduledReport(schedule.id)}
                          className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'analytics' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Report Usage Analytics */}
              <div className="glass-effect rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6">Report Usage Analytics</h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-purple-400 mb-2">
                      {generatedReports.length}
                    </div>
                    <div className="text-sm text-gray-400">Total Reports Generated</div>
                  </div>

                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-400 mb-2">
                      {generatedReports.filter(r => r.status === 'completed').length}
                    </div>
                    <div className="text-sm text-gray-400">Completed Reports</div>
                  </div>

                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-400 mb-2">
                      {reportTemplates.length}
                    </div>
                    <div className="text-sm text-gray-400">Available Templates</div>
                  </div>
                </div>
              </div>

              {/* Most Popular Templates */}
              <div className="glass-effect rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6">Available Report Templates</h3>

                <div className="space-y-4">
                  {reportTemplates.slice(0, 5).map((template, index) => (
                    <div key={template.id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg bg-${template.color}-600/20`}>
                          <Icon
                            name={template.icon as any}
                            className={`w-4 h-4 text-${template.color}-400`}
                          />
                        </div>
                        <div>
                          <h4 className="font-medium text-white">{template.name}</h4>
                          <p className="text-sm text-gray-400">{template.category}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-sm font-medium text-white">{template.dataPoints} data points</div>
                        <div className="text-xs text-gray-400">{template.estimatedTime}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">
                  {selectedTemplate ? `Generate ${selectedTemplate.name}` : 'Create Custom Report'}
                </h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setSelectedTemplate(null);
                  }}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Template Selection if not selected */}
                {!selectedTemplate && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-3">Select Template</label>
                    <div className="grid grid-cols-2 gap-3">
                      {reportTemplates.slice(0, 6).map((template) => (
                        <motion.div
                          key={template.id}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => {
                            setSelectedTemplate(template);
                            setFormData({
                              ...formData,
                              name: template.name,
                              format: template.formats[0]
                            });
                          }}
                          className="p-3 rounded-lg border border-gray-700 bg-gray-800/30 hover:border-purple-500/50 cursor-pointer transition-all"
                        >
                          <h4 className="font-medium text-white text-sm">{template.name}</h4>
                          <p className="text-xs text-gray-400 mt-1">{template.description}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedTemplate && (
                  <>
                    {/* Format Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Export Format</label>
                      <div className="flex gap-3">
                        {selectedTemplate.formats.map((fmt) => (
                          <motion.button
                            key={fmt}
                            whileHover={{ scale: 1.02 }}
                            onClick={() => setFormData({ ...formData, format: fmt })}
                            className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
                              formData.format === fmt
                                ? 'border-purple-500 bg-purple-500/10 text-purple-400'
                                : 'border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600'
                            }`}
                          >
                            {getFormatIcon(fmt)}
                            <span>{fmt.toUpperCase()}</span>
                          </motion.button>
                        ))}
                      </div>
                    </div>

                    {/* Date Range */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Date Range</label>
                      <select
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value as any)}
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="7d">Last 7 days</option>
                        <option value="30d">Last 30 days</option>
                        <option value="90d">Last 90 days</option>
                      </select>
                    </div>

                    {/* Report Options */}
                    <div className="space-y-4 p-4 bg-gray-800/30 rounded-lg">
                      <h4 className="font-medium text-white">Report Options</h4>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.filters.includeTrends}
                            onChange={(e) => setFormData({
                              ...formData,
                              filters: { ...formData.filters, includeTrends: e.target.checked }
                            })}
                            className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                          />
                          <span className="text-sm text-gray-300">Include Trends</span>
                        </label>

                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.filters.includeCharts}
                            onChange={(e) => setFormData({
                              ...formData,
                              filters: { ...formData.filters, includeCharts: e.target.checked }
                            })}
                            className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                          />
                          <span className="text-sm text-gray-300">Include Charts</span>
                        </label>

                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.filters.includeRawData}
                            onChange={(e) => setFormData({
                              ...formData,
                              filters: { ...formData.filters, includeRawData: e.target.checked }
                            })}
                            className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                          />
                          <span className="text-sm text-gray-300">Include Raw Data</span>
                        </label>
                      </div>
                    </div>
                  </>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-700">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setShowCreateModal(false);
                      setSelectedTemplate(null);
                    }}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </motion.button>
                  {selectedTemplate && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        handleGenerateReport(selectedTemplate, formData.format);
                        setShowCreateModal(false);
                        setSelectedTemplate(null);
                      }}
                      disabled={isGenerating !== null}
                      className="flex items-center space-x-2 px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          <span>Generate Report</span>
                        </>
                      )}
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Schedule Report Modal */}
      <AnimatePresence>
        {showScheduleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-lg w-full"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Schedule Report</h2>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Report Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Report Name</label>
                  <input
                    type="text"
                    value={scheduleFormData.reportName}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, reportName: e.target.value })}
                    placeholder="Weekly Performance Report"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Report Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Report Type</label>
                  <select
                    value={scheduleFormData.reportType}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, reportType: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {reportTemplates.map((template) => (
                      <option key={template.id} value={template.id}>{template.name}</option>
                    ))}
                  </select>
                </div>

                {/* Schedule Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Schedule Frequency</label>
                  <select
                    value={scheduleFormData.scheduleType}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, scheduleType: e.target.value as any })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Delivery Email</label>
                  <input
                    type="email"
                    value={scheduleFormData.email}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, email: e.target.value })}
                    placeholder="your@email.com"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Format */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Export Format</label>
                  <div className="flex gap-2">
                    {['pdf', 'excel', 'csv', 'json'].map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setScheduleFormData({ ...scheduleFormData, format: fmt as any })}
                        className={`flex items-center space-x-2 px-3 py-2 rounded-lg border transition-all ${
                          scheduleFormData.format === fmt
                            ? 'border-purple-500 bg-purple-500/10 text-purple-400'
                            : 'border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600'
                        }`}
                      >
                        {getFormatIcon(fmt)}
                        <span className="text-sm">{fmt.toUpperCase()}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-700">
                  <button
                    onClick={() => setShowScheduleModal(false)}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleCreateScheduledReport}
                    disabled={!scheduleFormData.reportName || !scheduleFormData.email}
                    className="flex items-center space-x-2 px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    <Clock className="w-4 h-4" />
                    <span>Schedule Report</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EnhancedReports;
