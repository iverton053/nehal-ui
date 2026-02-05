/**
 * Ad Report Scheduler
 *
 * Dashboard for generating and scheduling ad campaign reports.
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportSchedulerStore } from '../../stores/reportSchedulerStore';
import { CreateScheduledReportData, GenerateReportData } from '../../services/reportSchedulerService';

interface AdReportSchedulerProps {
  userId: string;
}

const AdReportScheduler: React.FC<AdReportSchedulerProps> = ({ userId }) => {
  const {
    templates,
    reports,
    scheduledReports,
    loading,
    error,
    activeTab,
    setActiveTab,
    fetchAll,
    generateReport,
    deleteReport,
    downloadReport,
    createScheduledReport,
    updateScheduledReport,
    deleteScheduledReport,
    sendScheduledReportNow,
    clearError
  } = useReportSchedulerStore();

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  useEffect(() => {
    fetchAll(userId);
  }, [userId]);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'generate', label: 'Generate Report' },
    { id: 'history', label: 'Report History' },
    { id: 'scheduled', label: 'Scheduled Reports' }
  ] as const;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-400 bg-green-500/20';
      case 'generating': return 'text-yellow-400 bg-yellow-500/20';
      case 'failed': return 'text-red-400 bg-red-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const getDayName = (day: number) => {
    return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day];
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Total Reports</p>
          <p className="text-2xl font-bold text-white">{reports.length}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Completed</p>
          <p className="text-2xl font-bold text-green-400">
            {reports.filter(r => r.status === 'completed').length}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Scheduled</p>
          <p className="text-2xl font-bold text-purple-400">{scheduledReports.length}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Active Schedules</p>
          <p className="text-2xl font-bold text-blue-400">
            {scheduledReports.filter(r => r.isActive).length}
          </p>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-dark-card border border-dark-border rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => setShowGenerateModal(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Generate Report
          </button>
          <button
            onClick={() => setShowScheduleModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Schedule Report
          </button>
        </div>
      </motion.div>

      {/* Recent Reports */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-dark-card border border-dark-border rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Recent Reports</h3>
        <div className="space-y-3">
          {reports.slice(0, 5).map((report) => (
            <div
              key={report._id}
              className="flex items-center justify-between p-3 bg-dark-lighter rounded-lg"
            >
              <div className="flex items-center gap-3">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(report.status)}`}>
                  {report.status}
                </span>
                <div>
                  <p className="text-white font-medium">{report.name}</p>
                  <p className="text-gray-400 text-sm">
                    {new Date(report.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              {report.status === 'completed' && (
                <button
                  onClick={() => downloadReport(report._id, `${report.name}.${report.format}`)}
                  className="text-purple-400 hover:text-purple-300 text-sm"
                >
                  Download
                </button>
              )}
            </div>
          ))}
          {reports.length === 0 && (
            <p className="text-gray-500 text-center py-4">No reports generated yet</p>
          )}
        </div>
      </motion.div>

      {/* Report Templates */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-dark-card border border-dark-border rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Available Templates</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <div
              key={template.id}
              className="p-4 bg-dark-lighter rounded-lg"
            >
              <h4 className="text-white font-medium">{template.name}</h4>
              <p className="text-gray-400 text-sm mt-1">{template.description}</p>
              <div className="flex gap-2 mt-3">
                {template.supportedFormats.map(format => (
                  <span key={format} className="px-2 py-0.5 bg-dark-border rounded text-xs text-gray-400 uppercase">
                    {format}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );

  const renderGenerateTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Generate New Report</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => (
          <motion.div
            key={template.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-dark-card border border-dark-border rounded-lg p-6 hover:border-purple-500/50 transition-colors cursor-pointer"
            onClick={() => setShowGenerateModal(true)}
          >
            <h4 className="text-white font-semibold text-lg">{template.name}</h4>
            <p className="text-gray-400 text-sm mt-2">{template.description}</p>
            <div className="mt-4 flex items-center justify-between">
              <div className="flex gap-2">
                {template.supportedFormats.slice(0, 3).map(format => (
                  <span key={format} className="px-2 py-0.5 bg-dark-lighter rounded text-xs text-gray-400 uppercase">
                    {format}
                  </span>
                ))}
              </div>
              <span className="text-gray-500 text-xs">{template.estimatedTime}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-4">
      <div className="bg-dark-card border border-dark-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-dark-lighter">
            <tr>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Report Name</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Type</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Format</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Status</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Size</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Created</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report._id} className="border-t border-dark-border hover:bg-dark-lighter/50">
                <td className="p-3 text-white font-medium">{report.name}</td>
                <td className="p-3 text-gray-300 capitalize">{report.type}</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 bg-dark-lighter rounded text-xs text-gray-400 uppercase">
                    {report.format}
                  </span>
                </td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(report.status)}`}>
                    {report.status}
                  </span>
                </td>
                <td className="p-3 text-gray-400 text-sm">
                  {report.file_size ? formatFileSize(report.file_size) : '-'}
                </td>
                <td className="p-3 text-gray-400 text-sm">
                  {new Date(report.createdAt).toLocaleDateString()}
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    {report.status === 'completed' && (
                      <button
                        onClick={() => downloadReport(report._id, `${report.name}.${report.format}`)}
                        className="text-purple-400 hover:text-purple-300 text-sm"
                      >
                        Download
                      </button>
                    )}
                    <button
                      onClick={() => deleteReport(report._id)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {reports.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500">
                  No reports found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderScheduled = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Scheduled Reports</h3>
        <button
          onClick={() => setShowScheduleModal(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          + New Schedule
        </button>
      </div>

      <div className="grid gap-4">
        {scheduledReports.map((schedule) => (
          <motion.div
            key={schedule._id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-dark-card border border-dark-border rounded-lg p-4"
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-3">
                  <h4 className="text-white font-medium">{schedule.name}</h4>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    schedule.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {schedule.isActive ? 'Active' : 'Paused'}
                  </span>
                  <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded text-xs capitalize">
                    {schedule.type.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-gray-400 text-sm mt-1">
                  {schedule.frequency === 'daily' && `Daily at ${schedule.schedule.hour}:00`}
                  {schedule.frequency === 'weekly' && `Weekly on ${getDayName(schedule.schedule.dayOfWeek || 0)} at ${schedule.schedule.hour}:00`}
                  {schedule.frequency === 'monthly' && `Monthly on day ${schedule.schedule.dayOfMonth} at ${schedule.schedule.hour}:00`}
                </p>
                <div className="flex gap-4 mt-2 text-sm">
                  <span className="text-gray-500">
                    Recipients: {schedule.recipients.length}
                  </span>
                  <span className="text-gray-500">
                    Format: {schedule.format.toUpperCase()}
                  </span>
                  {schedule.lastSent && (
                    <span className="text-gray-500">
                      Last sent: {new Date(schedule.lastSent).toLocaleDateString()}
                    </span>
                  )}
                  {schedule.nextRun && (
                    <span className="text-gray-500">
                      Next run: {new Date(schedule.nextRun).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => sendScheduledReportNow(schedule._id)}
                  className="text-blue-400 hover:text-blue-300 text-sm"
                >
                  Send Now
                </button>
                <button
                  onClick={() => updateScheduledReport(schedule._id, { isActive: !schedule.isActive })}
                  className={`text-sm ${schedule.isActive ? 'text-gray-400' : 'text-green-400'}`}
                >
                  {schedule.isActive ? 'Pause' : 'Activate'}
                </button>
                <button
                  onClick={() => deleteScheduledReport(schedule._id)}
                  className="text-red-400 hover:text-red-300 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        ))}
        {scheduledReports.length === 0 && (
          <div className="bg-dark-card border border-dark-border rounded-lg p-8 text-center text-gray-500">
            No scheduled reports. Create your first schedule above.
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Report Scheduler</h1>
          <p className="text-gray-400">Generate and schedule ad campaign reports</p>
        </div>
      </div>

      {/* Error Display */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-red-500/20 border border-red-500/30 rounded-lg p-4"
          >
            <div className="flex justify-between items-center">
              <p className="text-red-400">{error}</p>
              <button onClick={clearError} className="text-red-400 hover:text-red-300">
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="border-b border-dark-border">
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'text-purple-400 border-purple-400'
                  : 'text-gray-400 border-transparent hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading.templates && activeTab === 'overview' && (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
        </div>
      )}

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && !loading.templates && renderOverview()}
          {activeTab === 'generate' && renderGenerateTab()}
          {activeTab === 'history' && renderHistory()}
          {activeTab === 'scheduled' && renderScheduled()}
        </motion.div>
      </AnimatePresence>

      {/* Generate Report Modal */}
      <AnimatePresence>
        {showGenerateModal && (
          <GenerateReportModal
            templates={templates}
            onClose={() => setShowGenerateModal(false)}
            onGenerate={async (data) => {
              await generateReport(userId, data);
              setShowGenerateModal(false);
            }}
            isGenerating={loading.generating}
          />
        )}
      </AnimatePresence>

      {/* Schedule Report Modal */}
      <AnimatePresence>
        {showScheduleModal && (
          <ScheduleReportModal
            onClose={() => setShowScheduleModal(false)}
            onSchedule={async (data) => {
              await createScheduledReport(data);
              setShowScheduleModal(false);
            }}
            isLoading={loading.action}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Generate Report Modal
const GenerateReportModal: React.FC<{
  templates: { id: string; name: string }[];
  onClose: () => void;
  onGenerate: (data: GenerateReportData) => Promise<void>;
  isGenerating: boolean;
}> = ({ templates, onClose, onGenerate, isGenerating }) => {
  const [formData, setFormData] = useState({
    reportName: '',
    reportType: 'campaign',
    format: 'pdf',
    includeCharts: true,
    includeTables: true,
    includeInsights: true
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGenerate({
      reportName: formData.reportName,
      reportType: formData.reportType,
      format: formData.format,
      config: {
        includeCharts: formData.includeCharts,
        includeTables: formData.includeTables,
        includeInsights: formData.includeInsights
      }
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        className="bg-dark-card border border-dark-border rounded-lg p-6 w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold text-white mb-4">Generate Report</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Report Name</label>
            <input
              type="text"
              value={formData.reportName}
              onChange={e => setFormData({ ...formData, reportName: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              placeholder="Monthly Performance Report"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Template</label>
              <select
                value={formData.reportType}
                onChange={e => setFormData({ ...formData, reportType: e.target.value })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                {templates.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Format</label>
              <select
                value={formData.format}
                onChange={e => setFormData({ ...formData, format: e.target.value })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                <option value="pdf">PDF</option>
                <option value="excel">Excel</option>
                <option value="csv">CSV</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-gray-300 text-sm">
              <input
                type="checkbox"
                checked={formData.includeCharts}
                onChange={e => setFormData({ ...formData, includeCharts: e.target.checked })}
                className="rounded border-dark-border"
              />
              Include Charts
            </label>
            <label className="flex items-center gap-2 text-gray-300 text-sm">
              <input
                type="checkbox"
                checked={formData.includeTables}
                onChange={e => setFormData({ ...formData, includeTables: e.target.checked })}
                className="rounded border-dark-border"
              />
              Include Data Tables
            </label>
            <label className="flex items-center gap-2 text-gray-300 text-sm">
              <input
                type="checkbox"
                checked={formData.includeInsights}
                onChange={e => setFormData({ ...formData, includeInsights: e.target.checked })}
                className="rounded border-dark-border"
              />
              Include AI Insights
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-dark-lighter hover:bg-dark-border text-white px-4 py-2 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {isGenerating ? 'Generating...' : 'Generate'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Schedule Report Modal
const ScheduleReportModal: React.FC<{
  onClose: () => void;
  onSchedule: (data: CreateScheduledReportData) => Promise<void>;
  isLoading: boolean;
}> = ({ onClose, onSchedule, isLoading }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'campaign_performance' as const,
    frequency: 'weekly' as const,
    dayOfWeek: 1,
    dayOfMonth: 1,
    hour: 9,
    recipients: '',
    format: 'pdf'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSchedule({
      name: formData.name,
      type: formData.type,
      frequency: formData.frequency,
      schedule: {
        dayOfWeek: formData.frequency === 'weekly' ? formData.dayOfWeek : undefined,
        dayOfMonth: formData.frequency === 'monthly' ? formData.dayOfMonth : undefined,
        hour: formData.hour,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      recipients: formData.recipients.split(',').map(r => r.trim()),
      format: formData.format
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        className="bg-dark-card border border-dark-border rounded-lg p-6 w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold text-white mb-4">Schedule Report</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Schedule Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              placeholder="Weekly Performance Report"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Report Type</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                <option value="campaign_performance">Campaign Performance</option>
                <option value="budget_summary">Budget Summary</option>
                <option value="audience_insights">Audience Insights</option>
                <option value="conversion_report">Conversion Report</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Frequency</label>
              <select
                value={formData.frequency}
                onChange={e => setFormData({ ...formData, frequency: e.target.value as any })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>
          {formData.frequency === 'weekly' && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Day of Week</label>
              <select
                value={formData.dayOfWeek}
                onChange={e => setFormData({ ...formData, dayOfWeek: Number(e.target.value) })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                <option value={0}>Sunday</option>
                <option value={1}>Monday</option>
                <option value={2}>Tuesday</option>
                <option value={3}>Wednesday</option>
                <option value={4}>Thursday</option>
                <option value={5}>Friday</option>
                <option value={6}>Saturday</option>
              </select>
            </div>
          )}
          {formData.frequency === 'monthly' && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Day of Month</label>
              <input
                type="number"
                min={1}
                max={28}
                value={formData.dayOfMonth}
                onChange={e => setFormData({ ...formData, dayOfMonth: Number(e.target.value) })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Time (Hour)</label>
              <select
                value={formData.hour}
                onChange={e => setFormData({ ...formData, hour: Number(e.target.value) })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>{i.toString().padStart(2, '0')}:00</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Format</label>
              <select
                value={formData.format}
                onChange={e => setFormData({ ...formData, format: e.target.value })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                <option value="pdf">PDF</option>
                <option value="csv">CSV</option>
                <option value="excel">Excel</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Recipients (comma-separated)</label>
            <input
              type="text"
              value={formData.recipients}
              onChange={e => setFormData({ ...formData, recipients: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              placeholder="email1@example.com, email2@example.com"
              required
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-dark-lighter hover:bg-dark-border text-white px-4 py-2 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {isLoading ? 'Creating...' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default AdReportScheduler;
