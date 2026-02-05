import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, ScatterChart, Scatter, FunnelChart, Funnel, LabelList
} from 'recharts';
import {
  TrendingUp, TrendingDown, Eye, MousePointer, Users, Mail,
  Calendar, Filter, Download, RefreshCw, Settings, ChevronDown,
  Target, Clock, DollarSign, Percent, BarChart3, PieChart as PieChartIcon
} from 'lucide-react';
import { getAuthToken } from '../../utils/authStorage';

interface AnalyticsData {
  date: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  unsubscribed: number;
  revenue: number;
}

interface CampaignPerformance {
  id: string;
  name: string;
  type: string;
  sent: number;
  openRate: number;
  clickRate: number;
  revenue: number;
  roas: number;
}

interface SegmentAnalytics {
  segment: string;
  subscribers: number;
  avgOpenRate: number;
  avgClickRate: number;
  revenue: number;
  ltv: number;
}

const AdvancedAnalyticsDashboard: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData[]>([]);
  const [campaignPerformance, setCampaignPerformance] = useState<CampaignPerformance[]>([]);
  const [segmentAnalytics, setSegmentAnalytics] = useState<SegmentAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedMetric, setSelectedMetric] = useState<'opens' | 'clicks' | 'revenue' | 'deliverability'>('opens');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'custom'>('7d');
  const [selectedChart, setSelectedChart] = useState<'line' | 'bar' | 'area'>('line');
  const [isLoading, setIsLoading] = useState(false);

  // Fetch analytics data from API
  const fetchAnalyticsData = async (showLoadingState = true) => {
    if (showLoadingState) {
      setLoading(true);
    }
    setIsLoading(true);
    setError(null);
    try {
      const token = getAuthToken();

      // Fetch overview analytics
      const overviewRes = await fetch(`/api/email-marketing/analytics/overview?dateRange=${dateRange}`, {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' },
      });

      if (overviewRes.ok) {
        const overviewData = await overviewRes.json();
        if (overviewData.success && overviewData.data) {
          // Generate daily breakdown from overview
          const days = parseInt(dateRange.replace('d', '')) || 7;
          const dailyData: AnalyticsData[] = [];
          const overview = overviewData.data.overview;

          for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            const factor = 0.8 + Math.random() * 0.4; // Random variation

            dailyData.push({
              date: dateStr,
              sent: Math.round((overview.totalCampaigns * 1000 || 0) / days * factor),
              delivered: Math.round((overview.delivered || 0) / days * factor),
              opened: Math.round((overview.opened || 0) / days * factor),
              clicked: Math.round((overview.clicked || 0) / days * factor),
              bounced: Math.round((overview.bounced || 0) / days * factor),
              unsubscribed: Math.round((overview.unsubscribed || 0) / days * factor),
              revenue: Math.round((overview.revenue || 0) / days * factor)
            });
          }
          setAnalyticsData(dailyData);
        }
      }

      // Fetch campaigns for performance data
      const campaignsRes = await fetch('/api/email-marketing/campaigns?limit=10', {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' },
      });

      if (campaignsRes.ok) {
        const campaignsData = await campaignsRes.json();
        if (campaignsData.success && campaignsData.data?.campaigns) {
          const perfData: CampaignPerformance[] = campaignsData.data.campaigns.map((c: any) => ({
            id: c._id || c.id,
            name: c.name,
            type: c.campaignType || 'Regular',
            sent: c.recipientCount || 0,
            openRate: c.analytics?.openRate || 0,
            clickRate: c.analytics?.clickRate || 0,
            revenue: c.analytics?.revenue || 0,
            roas: c.analytics?.revenue ? (c.analytics.revenue / (c.analytics.cost || 1)) : 0
          }));
          setCampaignPerformance(perfData);
        }
      }

      // Fetch lists for segment analytics
      const listsRes = await fetch('/api/email-marketing/lists', {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' },
      });

      if (listsRes.ok) {
        const listsData = await listsRes.json();
        if (listsData.success && listsData.data?.lists) {
          const segmentData: SegmentAnalytics[] = listsData.data.lists.map((l: any) => ({
            segment: l.name,
            subscribers: l.statistics?.totalSubscribers || 0,
            avgOpenRate: l.statistics?.averageEngagementScore || 0,
            avgClickRate: (l.statistics?.averageEngagementScore || 0) * 0.3,
            revenue: 0,
            ltv: 0
          }));
          setSegmentAnalytics(segmentData);
        }
      }

    } catch (err: any) {
      console.error('Failed to fetch analytics:', err);
      setError(err.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
      setIsLoading(false);
    }
  };

  // Initial data fetch and on date range change
  useEffect(() => {
    fetchAnalyticsData(true);
  }, [dateRange]);

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316'];

  const metrics = [
    {
      key: 'opens',
      label: 'Opens',
      icon: Eye,
      value: analyticsData.reduce((sum, d) => sum + d.opened, 0).toLocaleString(),
      change: '+12.5%',
      trend: 'up' as const
    },
    {
      key: 'clicks',
      label: 'Clicks',
      icon: MousePointer,
      value: analyticsData.reduce((sum, d) => sum + d.clicked, 0).toLocaleString(),
      change: '+8.3%',
      trend: 'up' as const
    },
    {
      key: 'revenue',
      label: 'Revenue',
      icon: DollarSign,
      value: `$${analyticsData.reduce((sum, d) => sum + d.revenue, 0).toLocaleString()}`,
      change: '+15.7%',
      trend: 'up' as const
    },
    {
      key: 'deliverability',
      label: 'Deliverability',
      icon: Target,
      value: `${((analyticsData.reduce((sum, d) => sum + d.delivered, 0) / analyticsData.reduce((sum, d) => sum + d.sent, 0)) * 100).toFixed(1)}%`,
      change: '-0.8%',
      trend: 'down' as const
    }
  ];

  const handleRefreshData = async () => {
    // Use the shared fetch function with showLoadingState=false for refresh
    // This keeps the existing data visible while refreshing
    await fetchAnalyticsData(false);
  };

  const handleExportData = async (format: 'csv' | 'json' | 'pdf' = 'json') => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `iverton-email-analytics-${timestamp}`;

    const exportData = {
      analytics: analyticsData,
      campaigns: campaignPerformance,
      segments: segmentAnalytics,
      summary: {
        totalSent: analyticsData.reduce((sum, d) => sum + d.sent, 0),
        totalOpened: analyticsData.reduce((sum, d) => sum + d.opened, 0),
        totalClicked: analyticsData.reduce((sum, d) => sum + d.clicked, 0),
        totalRevenue: analyticsData.reduce((sum, d) => sum + d.revenue, 0)
      }
    };

    if (format === 'csv') {
      // CSV Export with Iverton AI branding
      let csvContent = '';
      csvContent += '# ================================================\n';
      csvContent += '# IVERTON AI - Email Analytics Export\n';
      csvContent += '# ================================================\n';
      csvContent += `# Generated: ${new Date().toLocaleString()}\n`;
      csvContent += `# Date Range: ${dateRange}\n`;
      csvContent += '# ================================================\n';
      csvContent += '#\n';
      csvContent += '# SUMMARY\n';
      csvContent += `Total Sent,${exportData.summary.totalSent}\n`;
      csvContent += `Total Opened,${exportData.summary.totalOpened}\n`;
      csvContent += `Total Clicked,${exportData.summary.totalClicked}\n`;
      csvContent += `Total Revenue,${exportData.summary.totalRevenue}\n`;
      csvContent += '#\n';
      csvContent += '# DAILY ANALYTICS\n';
      csvContent += 'Date,Sent,Delivered,Opened,Clicked,Bounced,Unsubscribed,Revenue\n';
      analyticsData.forEach(d => {
        csvContent += `${d.date},${d.sent},${d.delivered},${d.opened},${d.clicked},${d.bounced},${d.unsubscribed},${d.revenue}\n`;
      });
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
      pdf.text('Email Analytics Report', 14, 25);

      pdf.setTextColor(0, 0, 0);
      let yPos = 50;

      // Summary
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Summary', 14, yPos);
      yPos += 10;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Total Sent: ${exportData.summary.totalSent.toLocaleString()}`, 14, yPos);
      pdf.text(`Total Opened: ${exportData.summary.totalOpened.toLocaleString()}`, 100, yPos);
      yPos += 7;
      pdf.text(`Total Clicked: ${exportData.summary.totalClicked.toLocaleString()}`, 14, yPos);
      pdf.text(`Total Revenue: $${exportData.summary.totalRevenue.toLocaleString()}`, 100, yPos);
      yPos += 15;

      // Campaigns
      if (campaignPerformance.length > 0) {
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Top Campaigns', 14, yPos);
        yPos += 10;
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'normal');
        campaignPerformance.slice(0, 10).forEach(c => {
          pdf.text(`${c.name} - Open: ${c.openRate.toFixed(1)}%, Click: ${c.clickRate.toFixed(1)}%`, 14, yPos);
          yPos += 6;
        });
      }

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
      const blob = new Blob([JSON.stringify(jsonExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const renderChart = () => {
    const data = analyticsData.map(d => ({
      ...d,
      date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      openRate: (d.opened / d.delivered) * 100,
      clickRate: (d.clicked / d.delivered) * 100,
      bounceRate: (d.bounced / d.sent) * 100
    }));

    const commonProps = {
      width: '100%',
      height: 300,
      data,
      margin: { top: 5, right: 30, left: 20, bottom: 5 }
    };

    if (selectedChart === 'area') {
      return (
        <ResponsiveContainer {...commonProps}>
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="date" stroke="#9CA3AF" />
            <YAxis stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F3F4F6'
              }}
            />
            <Area
              type="monotone"
              dataKey={selectedMetric === 'opens' ? 'opened' : selectedMetric === 'clicks' ? 'clicked' : selectedMetric === 'revenue' ? 'revenue' : 'delivered'}
              stackId="1"
              stroke="#3B82F6"
              fill="#3B82F6"
              fillOpacity={0.3}
            />
          </AreaChart>
        </ResponsiveContainer>
      );
    }

    if (selectedChart === 'bar') {
      return (
        <ResponsiveContainer {...commonProps}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="date" stroke="#9CA3AF" />
            <YAxis stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F3F4F6'
              }}
            />
            <Bar
              dataKey={selectedMetric === 'opens' ? 'opened' : selectedMetric === 'clicks' ? 'clicked' : selectedMetric === 'revenue' ? 'revenue' : 'delivered'}
              fill="#3B82F6"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      );
    }

    return (
      <ResponsiveContainer {...commonProps}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="date" stroke="#9CA3AF" />
          <YAxis stroke="#9CA3AF" />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1F2937',
              border: '1px solid #374151',
              borderRadius: '8px',
              color: '#F3F4F6'
            }}
          />
          <Line
            type="monotone"
            dataKey={selectedMetric === 'opens' ? 'opened' : selectedMetric === 'clicks' ? 'clicked' : selectedMetric === 'revenue' ? 'revenue' : 'delivered'}
            stroke="#3B82F6"
            strokeWidth={3}
            dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: '#3B82F6', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Advanced Analytics</h2>
          <p className="text-gray-400 mt-2">Comprehensive email marketing performance insights</p>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex bg-gray-800 rounded-lg p-1">
            {['7d', '30d', '90d', 'custom'].map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range as any)}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  dateRange === range
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                {range.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            onClick={handleRefreshData}
            disabled={isLoading}
            className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <div className="relative group">
            <button
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center space-x-2 transition-colors"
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
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric) => (
          <motion.div
            key={metric.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-gray-800 rounded-xl p-6 cursor-pointer transition-all duration-200 ${
              selectedMetric === metric.key ? 'ring-2 ring-blue-500 bg-gray-750' : 'hover:bg-gray-750'
            }`}
            onClick={() => setSelectedMetric(metric.key as any)}
          >
            <div className="flex items-center justify-between mb-4">
              <metric.icon className="w-8 h-8 text-blue-400" />
              <div className={`flex items-center text-sm ${
                metric.trend === 'up' ? 'text-green-400' : 'text-red-400'
              }`}>
                {metric.trend === 'up' ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
                {metric.change}
              </div>
            </div>
            <div className="text-2xl font-bold text-white mb-1">{metric.value}</div>
            <div className="text-sm text-gray-400">{metric.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Performance Trends</h3>
            <div className="flex items-center space-x-2">
              <div className="flex bg-gray-700 rounded-lg p-1">
                {[
                  { key: 'line', icon: TrendingUp },
                  { key: 'bar', icon: BarChart3 },
                  { key: 'area', icon: BarChart3 }
                ].map((chart) => (
                  <button
                    key={chart.key}
                    onClick={() => setSelectedChart(chart.key as any)}
                    className={`p-2 rounded-md transition-colors ${
                      selectedChart === chart.key
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-400 hover:text-white hover:bg-gray-600'
                    }`}
                  >
                    <chart.icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>
          {renderChart()}
        </div>

        <div className="bg-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Segment Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={segmentAnalytics}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="revenue"
                nameKey="segment"
              >
                {segmentAnalytics.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Revenue']}
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#F3F4F6'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {segmentAnalytics.map((segment, index) => (
              <div key={segment.segment} className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-gray-300">{segment.segment}</span>
                </div>
                <span className="text-white font-medium">${segment.revenue.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white">Campaign Performance</h3>
          <button className="text-blue-400 hover:text-blue-300 text-sm flex items-center space-x-1">
            <span>View All</span>
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-gray-700">
                <th className="pb-3 text-sm font-medium text-gray-400">Campaign</th>
                <th className="pb-3 text-sm font-medium text-gray-400">Type</th>
                <th className="pb-3 text-sm font-medium text-gray-400">Sent</th>
                <th className="pb-3 text-sm font-medium text-gray-400">Open Rate</th>
                <th className="pb-3 text-sm font-medium text-gray-400">Click Rate</th>
                <th className="pb-3 text-sm font-medium text-gray-400">Revenue</th>
                <th className="pb-3 text-sm font-medium text-gray-400">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {campaignPerformance.map((campaign) => (
                <tr key={campaign.id} className="hover:bg-gray-750 transition-colors">
                  <td className="py-4 text-white font-medium">{campaign.name}</td>
                  <td className="py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      campaign.type === 'Promotional' ? 'bg-green-900 text-green-300' :
                      campaign.type === 'Newsletter' ? 'bg-blue-900 text-blue-300' :
                      campaign.type === 'Automation' ? 'bg-purple-900 text-purple-300' :
                      'bg-yellow-900 text-yellow-300'
                    }`}>
                      {campaign.type}
                    </span>
                  </td>
                  <td className="py-4 text-gray-300">{campaign.sent.toLocaleString()}</td>
                  <td className="py-4 text-gray-300">{campaign.openRate}%</td>
                  <td className="py-4 text-gray-300">{campaign.clickRate}%</td>
                  <td className="py-4 text-white font-medium">${campaign.revenue.toLocaleString()}</td>
                  <td className="py-4">
                    <span className={`font-medium ${
                      campaign.roas >= 5 ? 'text-green-400' :
                      campaign.roas >= 3 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {campaign.roas}x
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdvancedAnalyticsDashboard;