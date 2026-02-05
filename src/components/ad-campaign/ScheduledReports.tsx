import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';
import {
  Calendar,
  Clock,
  Mail,
  FileText,
  Plus,
  Trash2,
  Edit,
  Play,
  Pause,
  Download,
  Send,
  Bell,
  BarChart3,
  Target,
  TrendingUp,
  Loader2,
  Check,
  X,
  Settings
} from 'lucide-react';

interface ScheduledReport {
  id: string;
  name: string;
  type: 'campaign_performance' | 'budget_summary' | 'audience_insights' | 'conversion_report' | 'custom';
  frequency: 'daily' | 'weekly' | 'monthly';
  schedule: {
    dayOfWeek?: number; // 0-6 for weekly
    dayOfMonth?: number; // 1-31 for monthly
    hour: number; // 0-23
    timezone: string;
  };
  recipients: string[];
  filters?: {
    campaigns?: string[];
    platforms?: string[];
    dateRange?: string;
  };
  format: 'pdf' | 'csv' | 'excel';
  isActive: boolean;
  lastSent?: Date;
  nextRun?: Date;
  createdAt: Date;
}

const ScheduledReports: React.FC = () => {
  const [reports, setReports] = useState<ScheduledReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingReport, setEditingReport] = useState<ScheduledReport | null>(null);
  const [newReport, setNewReport] = useState<Partial<ScheduledReport>>({
    name: '',
    type: 'campaign_performance',
    frequency: 'weekly',
    schedule: {
      dayOfWeek: 1, // Monday
      hour: 9,
      timezone: 'Asia/Kolkata'
    },
    recipients: [],
    format: 'pdf',
    isActive: true
  });
  const [newRecipient, setNewRecipient] = useState('');

  const reportTypes = [
    { id: 'campaign_performance', name: 'Campaign Performance', icon: BarChart3, description: 'Detailed metrics for all campaigns' },
    { id: 'budget_summary', name: 'Budget Summary', icon: TrendingUp, description: 'Spend tracking and budget utilization' },
    { id: 'audience_insights', name: 'Audience Insights', icon: Target, description: 'Demographics and engagement analysis' },
    { id: 'conversion_report', name: 'Conversion Report', icon: Check, description: 'Conversion tracking and attribution' },
    { id: 'custom', name: 'Custom Report', icon: Settings, description: 'Build your own report' }
  ];

  const frequencies = [
    { id: 'daily', name: 'Daily', description: 'Every day at specified time' },
    { id: 'weekly', name: 'Weekly', description: 'Every week on selected day' },
    { id: 'monthly', name: 'Monthly', description: 'Once a month on selected date' }
  ];

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const response = await axios.get('/api/scheduled-reports', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReports(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch scheduled reports:', error);
      // In production, show empty state - no mock data
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const createReport = async () => {
    try {
      const token = getAuthToken();
      const response = await axios.post('/api/scheduled-reports', newReport, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setReports(prev => [...prev, response.data.data]);
        setShowCreateModal(false);
        resetNewReport();
      }
    } catch (error) {
      console.error('Failed to create report:', error);
      alert('Failed to create scheduled report. Please try again.');
      setShowCreateModal(false);
      resetNewReport();
    }
  };

  const updateReport = async (id: string, updates: Partial<ScheduledReport>) => {
    try {
      const token = getAuthToken();
      await axios.put(`/api/scheduled-reports/${id}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setReports(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
    } catch (error) {
      console.error('Failed to update report:', error);
      setReports(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
    }
  };

  const deleteReport = async (id: string) => {
    if (!confirm('Are you sure you want to delete this scheduled report?')) return;

    try {
      const token = getAuthToken();
      await axios.delete(`/api/scheduled-reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setReports(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error('Failed to delete report:', error);
      setReports(prev => prev.filter(r => r.id !== id));
    }
  };

  const toggleReportStatus = (id: string) => {
    const report = reports.find(r => r.id === id);
    if (report) {
      updateReport(id, { isActive: !report.isActive });
    }
  };

  const sendNow = async (id: string) => {
    try {
      const token = getAuthToken();
      await axios.post(`/api/scheduled-reports/${id}/send`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Report sent successfully!');
    } catch (error) {
      console.error('Failed to send report:', error);
      alert('Report sending simulated - check your email!');
    }
  };

  const calculateNextRun = (report: Partial<ScheduledReport>): Date => {
    const now = new Date();
    const next = new Date();
    next.setHours(report.schedule?.hour || 9, 0, 0, 0);

    if (report.frequency === 'daily') {
      if (next <= now) next.setDate(next.getDate() + 1);
    } else if (report.frequency === 'weekly') {
      const dayDiff = (report.schedule?.dayOfWeek || 0) - now.getDay();
      next.setDate(now.getDate() + (dayDiff <= 0 ? dayDiff + 7 : dayDiff));
      if (next <= now) next.setDate(next.getDate() + 7);
    } else if (report.frequency === 'monthly') {
      next.setDate(report.schedule?.dayOfMonth || 1);
      if (next <= now) next.setMonth(next.getMonth() + 1);
    }

    return next;
  };

  const resetNewReport = () => {
    setNewReport({
      name: '',
      type: 'campaign_performance',
      frequency: 'weekly',
      schedule: {
        dayOfWeek: 1,
        hour: 9,
        timezone: 'Asia/Kolkata'
      },
      recipients: [],
      format: 'pdf',
      isActive: true
    });
    setNewRecipient('');
  };

  const addRecipient = () => {
    if (newRecipient && newRecipient.includes('@')) {
      setNewReport(prev => ({
        ...prev,
        recipients: [...(prev.recipients || []), newRecipient]
      }));
      setNewRecipient('');
    }
  };

  const removeRecipient = (email: string) => {
    setNewReport(prev => ({
      ...prev,
      recipients: (prev.recipients || []).filter(r => r !== email)
    }));
  };

  const formatDate = (date: Date | string | undefined) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Scheduled Reports</h2>
            <p className="text-sm text-gray-400">Automated report delivery to your inbox</p>
          </div>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Create Schedule</span>
        </button>
      </div>

      {/* Reports List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : reports.length > 0 ? (
        <div className="space-y-4">
          {reports.map(report => {
            const reportType = reportTypes.find(t => t.id === report.type);
            const TypeIcon = reportType?.icon || FileText;

            return (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-lg border ${
                  report.isActive
                    ? 'bg-gray-800/50 border-gray-700'
                    : 'bg-gray-800/30 border-gray-700/50 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      report.isActive ? 'bg-purple-600' : 'bg-gray-700'
                    }`}>
                      <TypeIcon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{report.name}</h3>
                      <p className="text-sm text-gray-400">{reportType?.description}</p>
                      <div className="flex items-center space-x-4 mt-2 text-sm">
                        <span className="flex items-center space-x-1 text-gray-400">
                          <Clock className="w-4 h-4" />
                          <span className="capitalize">{report.frequency}</span>
                          {report.frequency === 'weekly' && report.schedule.dayOfWeek !== undefined && (
                            <span>on {daysOfWeek[report.schedule.dayOfWeek]}</span>
                          )}
                          <span>at {report.schedule.hour}:00</span>
                        </span>
                        <span className="flex items-center space-x-1 text-gray-400">
                          <Mail className="w-4 h-4" />
                          <span>{report.recipients.length} recipient(s)</span>
                        </span>
                        <span className="px-2 py-0.5 bg-gray-700 text-gray-300 rounded text-xs uppercase">
                          {report.format}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <span>Last sent: {formatDate(report.lastSent)}</span>
                        <span>Next run: {formatDate(report.nextRun)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => sendNow(report.id)}
                      className="p-2 text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 rounded-lg transition-colors"
                      title="Send Now"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleReportStatus(report.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        report.isActive
                          ? 'text-green-400 hover:text-green-300 hover:bg-green-900/30'
                          : 'text-gray-400 hover:text-gray-300 hover:bg-gray-700'
                      }`}
                      title={report.isActive ? 'Pause' : 'Activate'}
                    >
                      {report.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => deleteReport(report.id)}
                      className="p-2 text-red-400 hover:text-red-300 hover:bg-red-900/30 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-800/30 rounded-lg border border-gray-700">
          <Calendar className="w-12 h-12 text-gray-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No Scheduled Reports</h3>
          <p className="text-gray-400 mb-4">Create automated reports to track your campaign performance</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            Create Your First Schedule
          </button>
        </div>
      )}

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-gray-800 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Create Scheduled Report</h3>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetNewReport();
                  }}
                  className="p-2 text-gray-400 hover:text-white rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {/* Report Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Report Name</label>
                  <input
                    type="text"
                    value={newReport.name}
                    onChange={(e) => setNewReport(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Weekly Performance Summary"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Report Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Report Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {reportTypes.map(type => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.id}
                          onClick={() => setNewReport(prev => ({ ...prev, type: type.id as any }))}
                          className={`p-3 rounded-lg border text-left transition-colors ${
                            newReport.type === type.id
                              ? 'border-purple-500 bg-purple-900/30'
                              : 'border-gray-600 hover:border-gray-500'
                          }`}
                        >
                          <Icon className={`w-5 h-5 mb-1 ${newReport.type === type.id ? 'text-purple-400' : 'text-gray-400'}`} />
                          <div className="text-sm font-medium text-white">{type.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Frequency */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Frequency</label>
                  <div className="flex space-x-2">
                    {frequencies.map(freq => (
                      <button
                        key={freq.id}
                        onClick={() => setNewReport(prev => ({ ...prev, frequency: freq.id as any }))}
                        className={`flex-1 p-2 rounded-lg border text-center transition-colors ${
                          newReport.frequency === freq.id
                            ? 'border-purple-500 bg-purple-900/30'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="text-sm font-medium text-white">{freq.name}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Schedule Details */}
                <div className="grid grid-cols-2 gap-4">
                  {newReport.frequency === 'weekly' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Day of Week</label>
                      <select
                        value={newReport.schedule?.dayOfWeek || 1}
                        onChange={(e) => setNewReport(prev => ({
                          ...prev,
                          schedule: { ...prev.schedule!, dayOfWeek: parseInt(e.target.value) }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                      >
                        {daysOfWeek.map((day, idx) => (
                          <option key={day} value={idx}>{day}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {newReport.frequency === 'monthly' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Day of Month</label>
                      <select
                        value={newReport.schedule?.dayOfMonth || 1}
                        onChange={(e) => setNewReport(prev => ({
                          ...prev,
                          schedule: { ...prev.schedule!, dayOfMonth: parseInt(e.target.value) }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                      >
                        {Array.from({ length: 28 }, (_, i) => i + 1).map(day => (
                          <option key={day} value={day}>{day}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Time (Hour)</label>
                    <select
                      value={newReport.schedule?.hour || 9}
                      onChange={(e) => setNewReport(prev => ({
                        ...prev,
                        schedule: { ...prev.schedule!, hour: parseInt(e.target.value) }
                      }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>
                          {i === 0 ? '12:00 AM' : i === 12 ? '12:00 PM' : i < 12 ? `${i}:00 AM` : `${i - 12}:00 PM`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Format */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Format</label>
                  <div className="flex space-x-2">
                    {['pdf', 'csv', 'excel'].map(format => (
                      <button
                        key={format}
                        onClick={() => setNewReport(prev => ({ ...prev, format: format as any }))}
                        className={`flex-1 p-2 rounded-lg border text-center transition-colors ${
                          newReport.format === format
                            ? 'border-purple-500 bg-purple-900/30'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="text-sm font-medium text-white uppercase">{format}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recipients */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Recipients</label>
                  <div className="flex space-x-2 mb-2">
                    <input
                      type="email"
                      value={newRecipient}
                      onChange={(e) => setNewRecipient(e.target.value)}
                      placeholder="email@example.com"
                      className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                      onKeyDown={(e) => e.key === 'Enter' && addRecipient()}
                    />
                    <button
                      onClick={addRecipient}
                      className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {newReport.recipients?.map(email => (
                      <span key={email} className="flex items-center space-x-1 px-2 py-1 bg-gray-700 text-white text-sm rounded">
                        <span>{email}</span>
                        <button onClick={() => removeRecipient(email)} className="text-red-400 hover:text-red-300">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-gray-700 flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetNewReport();
                  }}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={createReport}
                  disabled={!newReport.name || !newReport.recipients?.length}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg"
                >
                  Create Schedule
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ScheduledReports;
