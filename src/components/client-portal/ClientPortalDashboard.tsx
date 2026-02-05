// Client Portal Dashboard - Main dashboard for client portal users

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  Settings,
  Bell,
  User,
  LogOut,
  Eye,
  Shield,
  Clock,
  Loader2
} from 'lucide-react';
import { ClientPortalUser, ClientPortal, PortalWidgetType, ClientPortalDashboardData } from '../../types/clientPortal';
import { clientPortalService } from '../../services/clientPortalService';
import { portalCrmSyncService } from '../../services/portalCrmSyncService';
import ClientPortalWidget from './ClientPortalWidget';
import ClientPortalHeader from './ClientPortalHeader';
import ClientPortalSidebar, { PortalSection } from './ClientPortalSidebar';
import PortalReports from './PortalReports';
import PortalCalendar from './PortalCalendar';
import PortalMessages from './PortalMessages';
import PortalDownloads from './PortalDownloads';
import PortalInvoices from './PortalInvoices';
import { format } from 'date-fns';

interface ClientPortalDashboardProps {
  user: ClientPortalUser;
  portal: ClientPortal;
  onLogout: () => void;
}

const ClientPortalDashboard: React.FC<ClientPortalDashboardProps> = ({ user, portal, onLogout }) => {
  const [dashboardData, setDashboardData] = useState<ClientPortalDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState('30d');
  const [activeSection, setActiveSection] = useState<PortalSection>('dashboard');

  useEffect(() => {
    loadDashboardData();
  }, [portal.id]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      const response = await clientPortalService.getPortalDashboard(portal.id);
      if (response.success && response.data) {
        setDashboardData(response.data);
        setError(null);

        // Log portal access to CRM (only on initial load)
        portalCrmSyncService.onPortalAccess({
          portalId: portal.id,
          userEmail: user.email,
          userName: user.name,
          portalName: portal.name
        }).catch(err => console.warn('CRM sync failed:', err));
      } else {
        setError(response.error || 'Failed to load dashboard data');
      }
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error('Dashboard load error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    onLogout();
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadReport = async (format: 'pdf' | 'csv' | 'excel') => {
    try {
      setIsExporting(true);
      const days = selectedDateRange === '7d' ? 7 :
                   selectedDateRange === '30d' ? 30 :
                   selectedDateRange === '90d' ? 90 : 365;

      const result = await clientPortalService.exportDashboard(portal.id, format, days);

      if (!result.success) {
        setError(result.error || `Failed to export ${format.toUpperCase()} report`);
      }
    } catch (err) {
      console.error('Export error:', err);
      setError(`Failed to export ${format.toUpperCase()} report`);
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading && !dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error && !dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8">
          <div className="w-16 h-16 bg-red-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Error</h2>
          <p className="text-gray-400 mb-6">{error}</p>
          <button
            onClick={loadDashboardData}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return null;
  }

  const { widgets, recent_activities, analytics_summary } = dashboardData;

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: portal.theme.background_type === 'solid' ? portal.theme.background_value : undefined,
        backgroundImage: portal.theme.background_type === 'gradient' ? portal.theme.background_value :
                        portal.theme.background_type === 'image' ? `url(${portal.theme.background_value})` : undefined,
        fontFamily: portal.theme.font_family === 'custom' ? `url(${portal.theme.custom_font_url})` : portal.theme.font_family,
        // Inject theme colors as CSS variables for consistent styling throughout the portal
        ['--portal-primary-color' as string]: portal.theme.primary_color || '#6366f1',
        ['--portal-secondary-color' as string]: portal.theme.secondary_color || '#8b5cf6',
        ['--portal-accent-color' as string]: portal.theme.accent_color || '#06b6d4',
        ['--portal-font-family' as string]: portal.theme.font_family || 'Inter'
      } as React.CSSProperties}
    >
      {/* Header */}
      <ClientPortalHeader
        portal={portal}
        user={user}
        onSignOut={handleSignOut}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />

      <div className="flex">
        {/* Sidebar */}
        <ClientPortalSidebar
          portal={portal}
          user={user}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeSection={activeSection}
          onNavigate={setActiveSection}
        />

        {/* Main Content */}
        <main className={`flex-1 p-4 md:p-6 ${sidebarOpen ? 'md:ml-64' : ''} transition-all duration-300`}>
          {/* Error Banner */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-red-900/20 border border-red-200 rounded-lg flex items-center justify-between"
            >
              <div className="flex items-center">
                <Shield className="w-5 h-5 text-red-600 mr-2" />
                <span className="text-red-300">{error}</span>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-600 hover:text-red-300"
              >
                ×
              </button>
            </motion.div>
          )}

          {/* Section Content */}
          {activeSection === 'dashboard' && (
            <>
              {/* Welcome Section */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
              >
                <div className="bg-white rounded-2xl shadow-sm border p-4 md:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 space-y-4 lg:space-y-0">
                    <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
                      {portal.branding.logo_url && (
                        <img
                          src={portal.branding.logo_url}
                          alt={portal.branding.company_name}
                          loading="lazy"
                          className="h-10 md:h-12 w-auto"
                        />
                      )}
                      <div>
                        <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-900">
                          Welcome back, {user.full_name}!
                        </h1>
                        <p className="text-sm md:text-base text-gray-400">{portal.branding.company_tagline}</p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
                      {/* Date Range Selector */}
                      <select
                        value={selectedDateRange}
                        onChange={(e) => setSelectedDateRange(e.target.value)}
                        className="w-full sm:w-auto px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="7d">Last 7 days</option>
                        <option value="30d">Last 30 days</option>
                        <option value="90d">Last 90 days</option>
                        <option value="1y">Last year</option>
                      </select>

                      {/* Download Report */}
                      <div className="relative group">
                        <button
                          disabled={isExporting}
                          className="flex items-center justify-center space-x-2 w-full sm:w-auto px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isExporting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                          <span>{isExporting ? 'Exporting...' : 'Export'}</span>
                        </button>

                        {!isExporting && (
                          <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-lg border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-[60]">
                            <div className="py-2">
                              <button
                                onClick={() => handleDownloadReport('pdf')}
                                className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors text-gray-700"
                              >
                                Download PDF Report
                              </button>
                              <button
                                onClick={() => handleDownloadReport('csv')}
                                className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors text-gray-700"
                              >
                                Export CSV Data
                              </button>
                              <button
                                onClick={() => handleDownloadReport('excel')}
                                className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors text-gray-700"
                              >
                                Export Excel File
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                    <div className="bg-gray-50 rounded-lg p-3 md:p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs md:text-sm text-gray-400">Total Visits</p>
                          <p className="text-lg md:text-2xl font-bold text-gray-900">
                            {analytics_summary.total_visits.toLocaleString()}
                          </p>
                        </div>
                        <Eye className="w-6 md:w-8 h-6 md:h-8 text-blue-600" />
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 md:p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs md:text-sm text-gray-400">Unique Visitors</p>
                          <p className="text-lg md:text-2xl font-bold text-gray-900">
                            {analytics_summary.unique_visitors.toLocaleString()}
                          </p>
                        </div>
                        <User className="w-6 md:w-8 h-6 md:h-8 text-green-600" />
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 md:p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs md:text-sm text-gray-400">Avg. Session</p>
                          <p className="text-lg md:text-2xl font-bold text-gray-900">
                            {Math.floor(analytics_summary.average_session_duration / 60)}m {analytics_summary.average_session_duration % 60}s
                          </p>
                        </div>
                        <Clock className="w-6 md:w-8 h-6 md:h-8 text-orange-600" />
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 md:p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs md:text-sm text-gray-400">Top Widget</p>
                          <p className="text-sm md:text-lg font-bold text-gray-900 capitalize">
                            {analytics_summary.most_viewed_widget.replace('_', ' ')}
                          </p>
                        </div>
                        <BarChart3 className="w-6 md:w-8 h-6 md:h-8 text-purple-600" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Widgets Grid */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6 mb-8"
              >
                {widgets.map((widget, index) => (
                  <motion.div
                    key={widget.widget_type}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <ClientPortalWidget
                      widget={widget}
                      portal={portal}
                      dateRange={selectedDateRange}
                      onRefresh={loadDashboardData}
                    />
                  </motion.div>
                ))}
              </motion.div>

              {/* Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-2xl shadow-sm border p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-2">
                    <Bell className="w-5 h-5 text-gray-400" />
                    <h2 className="text-xl font-bold text-gray-900">Recent Activity</h2>
                  </div>
                  <button className="text-blue-600 hover:text-blue-300 text-sm font-medium">
                    View All
                  </button>
                </div>

                <div className="space-y-4">
                  {recent_activities.length > 0 ? (
                    recent_activities.slice(0, 5).map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                        <div className="flex-1">
                          <p className="text-gray-900 font-medium">
                            {activity.activity_description}
                          </p>
                          <p className="text-sm text-gray-400">
                            {format(new Date(activity.created_at), 'MMM dd, yyyy at h:mm a')}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-400">No recent activity to show</p>
                    </div>
                  )}
                </div>
              </motion.div>
            </>
          )}

          {activeSection === 'reports' && (
            <PortalReports portalId={portal.id} />
          )}

          {activeSection === 'calendar' && (
            <PortalCalendar portalId={portal.id} />
          )}

          {activeSection === 'messages' && (
            <PortalMessages
              portalId={portal.id}
              userEmail={user.email}
              userName={user.full_name}
            />
          )}

          {activeSection === 'downloads' && (
            <PortalDownloads
              portalId={portal.id}
              userEmail={user.email}
              userName={user.full_name}
            />
          )}

          {activeSection === 'invoices' && (
            <PortalInvoices
              portalId={portal.id}
              clientId={user.client_id}
              userEmail={user.email}
            />
          )}

          {/* Footer */}
          <footer className="mt-12 py-8 border-t border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                {portal.branding.support_email && (
                  <a
                    href={`mailto:${portal.branding.support_email}`}
                    className="text-gray-400 hover:text-gray-900 transition-colors"
                  >
                    Support
                  </a>
                )}
                {portal.branding.website_url && (
                  <a
                    href={portal.branding.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-gray-900 transition-colors"
                  >
                    Visit Website
                  </a>
                )}
              </div>
              
              <div className="text-sm text-gray-400">
                {portal.branding.copyright_text || `© ${new Date().getFullYear()} ${portal.branding.company_name}`}
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default ClientPortalDashboard;