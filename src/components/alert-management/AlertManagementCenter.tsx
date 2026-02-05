/**
 * Alert Management Center
 *
 * Comprehensive dashboard for managing alerts and notifications.
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAlertManagementStore } from '../../stores/alertManagementStore';
import { Alert, NotificationTemplate, NotificationRule } from '../../services/alertApiService';

const AlertManagementCenter: React.FC = () => {
  const {
    alerts,
    alertStats,
    alertFilters,
    alertPagination,
    templates,
    rules,
    notificationMetrics,
    loading,
    error,
    activeTab,
    setActiveTab,
    setAlertFilters,
    fetchAll,
    acknowledgeAlert,
    resolveAlert,
    dismissAlert,
    bulkAcknowledgeAlerts,
    createTemplate,
    deleteTemplate,
    createRule,
    updateRule,
    deleteRule,
    testNotification,
    clearError
  } = useAlertManagementStore();

  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([]);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'alerts', label: 'Alerts' },
    { id: 'rules', label: 'Rules' },
    { id: 'templates', label: 'Templates' },
    { id: 'metrics', label: 'Metrics' }
  ] as const;

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/20';
      case 'high': return 'text-orange-400 bg-orange-500/20';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20';
      case 'low': return 'text-blue-400 bg-blue-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-red-400 bg-red-500/20';
      case 'acknowledged': return 'text-yellow-400 bg-yellow-500/20';
      case 'resolved': return 'text-green-400 bg-green-500/20';
      case 'dismissed': return 'text-gray-400 bg-gray-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const handleSelectAll = () => {
    if (selectedAlerts.length === alerts.length) {
      setSelectedAlerts([]);
    } else {
      setSelectedAlerts(alerts.map(a => a._id));
    }
  };

  const handleBulkAcknowledge = async () => {
    if (selectedAlerts.length > 0) {
      await bulkAcknowledgeAlerts(selectedAlerts);
      setSelectedAlerts([]);
    }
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
          <p className="text-gray-400 text-sm">Total Alerts</p>
          <p className="text-2xl font-bold text-white">{alertStats?.total || 0}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Active</p>
          <p className="text-2xl font-bold text-red-400">{alertStats?.active || 0}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Acknowledged</p>
          <p className="text-2xl font-bold text-yellow-400">{alertStats?.acknowledged || 0}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Resolved</p>
          <p className="text-2xl font-bold text-green-400">{alertStats?.resolved || 0}</p>
        </motion.div>
      </div>

      {/* Severity Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-dark-card border border-dark-border rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">By Severity</h3>
          <div className="space-y-3">
            {['critical', 'high', 'medium', 'low'].map(severity => (
              <div key={severity} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${
                    severity === 'critical' ? 'bg-red-500' :
                    severity === 'high' ? 'bg-orange-500' :
                    severity === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'
                  }`} />
                  <span className="text-gray-300 capitalize">{severity}</span>
                </div>
                <span className="text-white font-medium">
                  {alertStats?.bySeverity?.[severity] || 0}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-dark-card border border-dark-border rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">By Type</h3>
          <div className="space-y-3">
            {alertStats?.byType && Object.entries(alertStats.byType).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-gray-300 capitalize">{type}</span>
                <span className="text-white font-medium">{count}</span>
              </div>
            ))}
            {(!alertStats?.byType || Object.keys(alertStats.byType).length === 0) && (
              <p className="text-gray-500 text-sm">No alerts by type</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Notification Metrics Summary */}
      {notificationMetrics && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-dark-card border border-dark-border rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Notification Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-gray-400 text-sm">Total Sent</p>
              <p className="text-xl font-bold text-white">{notificationMetrics.totalSent}</p>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Success Rate</p>
              <p className="text-xl font-bold text-green-400">
                {(notificationMetrics.successRate * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Failed</p>
              <p className="text-xl font-bold text-red-400">{notificationMetrics.failedCount}</p>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Active Rules</p>
              <p className="text-xl font-bold text-purple-400">{rules.filter(r => r.isActive).length}</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderAlerts = () => (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-dark-card border border-dark-border rounded-lg p-4">
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={alertFilters.status || ''}
            onChange={(e) => setAlertFilters({ status: e.target.value || undefined, page: 1 })}
            className="bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white text-sm"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>

          <select
            value={alertFilters.severity || ''}
            onChange={(e) => setAlertFilters({ severity: e.target.value || undefined, page: 1 })}
            className="bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white text-sm"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={alertFilters.type || ''}
            onChange={(e) => setAlertFilters({ type: e.target.value || undefined, page: 1 })}
            className="bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white text-sm"
          >
            <option value="">All Types</option>
            <option value="budget">Budget</option>
            <option value="performance">Performance</option>
            <option value="anomaly">Anomaly</option>
            <option value="automation">Automation</option>
            <option value="system">System</option>
          </select>

          {selectedAlerts.length > 0 && (
            <button
              onClick={handleBulkAcknowledge}
              className="ml-auto bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
            >
              Acknowledge Selected ({selectedAlerts.length})
            </button>
          )}
        </div>
      </div>

      {/* Alerts Table */}
      <div className="bg-dark-card border border-dark-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-dark-lighter">
            <tr>
              <th className="p-3 text-left">
                <input
                  type="checkbox"
                  checked={selectedAlerts.length === alerts.length && alerts.length > 0}
                  onChange={handleSelectAll}
                  className="rounded border-dark-border"
                />
              </th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Severity</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Title</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Type</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Status</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Created</th>
              <th className="p-3 text-left text-gray-400 text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert._id} className="border-t border-dark-border hover:bg-dark-lighter/50">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedAlerts.includes(alert._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedAlerts([...selectedAlerts, alert._id]);
                      } else {
                        setSelectedAlerts(selectedAlerts.filter(id => id !== alert._id));
                      }
                    }}
                    className="rounded border-dark-border"
                  />
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                    {alert.severity}
                  </span>
                </td>
                <td className="p-3">
                  <p className="text-white font-medium">{alert.title}</p>
                  <p className="text-gray-400 text-sm truncate max-w-xs">{alert.message}</p>
                </td>
                <td className="p-3 text-gray-300 capitalize">{alert.type}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(alert.status)}`}>
                    {alert.status}
                  </span>
                </td>
                <td className="p-3 text-gray-400 text-sm">
                  {new Date(alert.createdAt).toLocaleDateString()}
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    {alert.status === 'active' && (
                      <button
                        onClick={() => acknowledgeAlert(alert._id)}
                        className="text-yellow-400 hover:text-yellow-300 text-sm"
                      >
                        Acknowledge
                      </button>
                    )}
                    {(alert.status === 'active' || alert.status === 'acknowledged') && (
                      <button
                        onClick={() => resolveAlert(alert._id)}
                        className="text-green-400 hover:text-green-300 text-sm"
                      >
                        Resolve
                      </button>
                    )}
                    <button
                      onClick={() => dismissAlert(alert._id)}
                      className="text-gray-400 hover:text-gray-300 text-sm"
                    >
                      Dismiss
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {alerts.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500">
                  No alerts found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {alertPagination.pages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: alertPagination.pages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => setAlertFilters({ page })}
              className={`px-3 py-1 rounded ${
                page === alertPagination.page
                  ? 'bg-purple-600 text-white'
                  : 'bg-dark-lighter text-gray-400 hover:bg-dark-border'
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderRules = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Notification Rules</h3>
        <button
          onClick={() => setShowRuleModal(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          + Add Rule
        </button>
      </div>

      <div className="grid gap-4">
        {rules.map((rule) => (
          <motion.div
            key={rule._id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-dark-card border border-dark-border rounded-lg p-4"
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-3">
                  <h4 className="text-white font-medium">{rule.name}</h4>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    rule.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {rule.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-gray-400 text-sm mt-1">
                  Triggers on: {rule.alertType} alerts ({rule.severityThreshold}+ severity)
                </p>
                <div className="flex gap-2 mt-2">
                  {rule.channels.map((channel, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-dark-lighter rounded text-xs text-gray-300">
                      {channel.type}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateRule(rule._id, { isActive: !rule.isActive })}
                  className={`text-sm ${rule.isActive ? 'text-gray-400' : 'text-green-400'}`}
                >
                  {rule.isActive ? 'Disable' : 'Enable'}
                </button>
                <button
                  onClick={() => deleteRule(rule._id)}
                  className="text-red-400 hover:text-red-300 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        ))}
        {rules.length === 0 && (
          <div className="bg-dark-card border border-dark-border rounded-lg p-8 text-center text-gray-500">
            No notification rules configured
          </div>
        )}
      </div>
    </div>
  );

  const renderTemplates = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Notification Templates</h3>
        <button
          onClick={() => setShowTemplateModal(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          + Add Template
        </button>
      </div>

      <div className="grid gap-4">
        {templates.map((template) => (
          <motion.div
            key={template._id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-dark-card border border-dark-border rounded-lg p-4"
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-3">
                  <h4 className="text-white font-medium">{template.name}</h4>
                  <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded text-xs">
                    {template.type}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    template.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {template.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {template.subject && (
                  <p className="text-gray-300 text-sm mt-1">Subject: {template.subject}</p>
                )}
                <p className="text-gray-400 text-sm mt-1 truncate max-w-lg">{template.body}</p>
                {template.variables.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {template.variables.map((v, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-dark-lighter rounded text-xs text-gray-400">
                        {`{{${v}}}`}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    const result = await testNotification(template.type, 'test@example.com', template._id);
                    setTestResult(result);
                    setTimeout(() => setTestResult(null), 3000);
                  }}
                  className="text-blue-400 hover:text-blue-300 text-sm"
                >
                  Test
                </button>
                <button
                  onClick={() => deleteTemplate(template._id)}
                  className="text-red-400 hover:text-red-300 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        ))}
        {templates.length === 0 && (
          <div className="bg-dark-card border border-dark-border rounded-lg p-8 text-center text-gray-500">
            No notification templates configured
          </div>
        )}
      </div>

      {/* Test Result Toast */}
      <AnimatePresence>
        {testResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`fixed bottom-4 right-4 px-4 py-3 rounded-lg ${
              testResult.success ? 'bg-green-500/20 border border-green-500/30' : 'bg-red-500/20 border border-red-500/30'
            }`}
          >
            <p className={testResult.success ? 'text-green-400' : 'text-red-400'}>
              {testResult.message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderMetrics = () => (
    <div className="space-y-6">
      {notificationMetrics ? (
        <>
          {/* Metrics Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-dark-card border border-dark-border rounded-lg p-4"
            >
              <p className="text-gray-400 text-sm">Total Sent</p>
              <p className="text-2xl font-bold text-white">{notificationMetrics.totalSent}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-dark-card border border-dark-border rounded-lg p-4"
            >
              <p className="text-gray-400 text-sm">Success Rate</p>
              <p className="text-2xl font-bold text-green-400">
                {(notificationMetrics.successRate * 100).toFixed(1)}%
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-dark-card border border-dark-border rounded-lg p-4"
            >
              <p className="text-gray-400 text-sm">Failed</p>
              <p className="text-2xl font-bold text-red-400">{notificationMetrics.failedCount}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-dark-card border border-dark-border rounded-lg p-4"
            >
              <p className="text-gray-400 text-sm">Channels</p>
              <p className="text-2xl font-bold text-purple-400">
                {Object.keys(notificationMetrics.byChannel).length}
              </p>
            </motion.div>
          </div>

          {/* By Channel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-dark-card border border-dark-border rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Notifications by Channel</h3>
            <div className="space-y-3">
              {Object.entries(notificationMetrics.byChannel).map(([channel, count]) => (
                <div key={channel} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`w-8 h-8 rounded flex items-center justify-center ${
                      channel === 'email' ? 'bg-blue-500/20 text-blue-400' :
                      channel === 'slack' ? 'bg-purple-500/20 text-purple-400' :
                      channel === 'webhook' ? 'bg-green-500/20 text-green-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {channel === 'email' ? '@' :
                       channel === 'slack' ? '#' :
                       channel === 'webhook' ? '{}' : '?'}
                    </span>
                    <span className="text-gray-300 capitalize">{channel}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-32 bg-dark-lighter rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full"
                        style={{ width: `${(count / notificationMetrics.totalSent) * 100}%` }}
                      />
                    </div>
                    <span className="text-white font-medium w-12 text-right">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Recent Notifications */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-dark-card border border-dark-border rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Recent Notifications</h3>
            <div className="space-y-3">
              {notificationMetrics.recentNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className="flex items-center justify-between p-3 bg-dark-lighter rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      notification.status === 'sent' ? 'bg-green-500/20 text-green-400' :
                      notification.status === 'failed' ? 'bg-red-500/20 text-red-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {notification.status}
                    </span>
                    <span className="text-gray-300 capitalize">{notification.type}</span>
                  </div>
                  <span className="text-gray-500 text-sm">
                    {new Date(notification.sentAt).toLocaleString()}
                  </span>
                </div>
              ))}
              {notificationMetrics.recentNotifications.length === 0 && (
                <p className="text-gray-500 text-center py-4">No recent notifications</p>
              )}
            </div>
          </motion.div>
        </>
      ) : (
        <div className="bg-dark-card border border-dark-border rounded-lg p-8 text-center text-gray-500">
          Loading notification metrics...
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Alert Management</h1>
          <p className="text-gray-400">Monitor and manage alerts and notifications</p>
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
      {(loading.alerts || loading.stats) && activeTab === 'overview' && (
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
          {activeTab === 'overview' && !loading.stats && renderOverview()}
          {activeTab === 'alerts' && renderAlerts()}
          {activeTab === 'rules' && renderRules()}
          {activeTab === 'templates' && renderTemplates()}
          {activeTab === 'metrics' && renderMetrics()}
        </motion.div>
      </AnimatePresence>

      {/* Add Rule Modal */}
      <AnimatePresence>
        {showRuleModal && (
          <RuleModal
            onClose={() => setShowRuleModal(false)}
            onSave={async (ruleData) => {
              await createRule(ruleData);
              setShowRuleModal(false);
            }}
            templates={templates}
          />
        )}
      </AnimatePresence>

      {/* Add Template Modal */}
      <AnimatePresence>
        {showTemplateModal && (
          <TemplateModal
            onClose={() => setShowTemplateModal(false)}
            onSave={async (templateData) => {
              await createTemplate(templateData);
              setShowTemplateModal(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Rule Modal Component
const RuleModal: React.FC<{
  onClose: () => void;
  onSave: (data: Partial<NotificationRule>) => Promise<void>;
  templates: NotificationTemplate[];
}> = ({ onClose, onSave, templates }) => {
  const [formData, setFormData] = useState({
    name: '',
    alertType: 'budget',
    severityThreshold: 'medium',
    channelType: 'email',
    templateId: '',
    recipients: ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: formData.name,
        alertType: formData.alertType,
        severityThreshold: formData.severityThreshold,
        channels: [{
          type: formData.channelType,
          templateId: formData.templateId,
          recipients: formData.recipients.split(',').map(r => r.trim())
        }],
        isActive: true
      });
    } finally {
      setSaving(false);
    }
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
        <h3 className="text-lg font-semibold text-white mb-4">Create Notification Rule</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Rule Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Alert Type</label>
              <select
                value={formData.alertType}
                onChange={e => setFormData({ ...formData, alertType: e.target.value })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                <option value="budget">Budget</option>
                <option value="performance">Performance</option>
                <option value="anomaly">Anomaly</option>
                <option value="automation">Automation</option>
                <option value="system">System</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Min Severity</label>
              <select
                value={formData.severityThreshold}
                onChange={e => setFormData({ ...formData, severityThreshold: e.target.value })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Channel</label>
            <select
              value={formData.channelType}
              onChange={e => setFormData({ ...formData, channelType: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
            >
              <option value="email">Email</option>
              <option value="slack">Slack</option>
              <option value="webhook">Webhook</option>
              <option value="sms">SMS</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Template (Optional)</label>
            <select
              value={formData.templateId}
              onChange={e => setFormData({ ...formData, templateId: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
            >
              <option value="">None</option>
              {templates.filter(t => t.type === formData.channelType).map(t => (
                <option key={t._id} value={t._id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Recipients (comma-separated)</label>
            <input
              type="text"
              value={formData.recipients}
              onChange={e => setFormData({ ...formData, recipients: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              placeholder="email@example.com, #slack-channel"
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
              disabled={saving}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Rule'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Template Modal Component
const TemplateModal: React.FC<{
  onClose: () => void;
  onSave: (data: Partial<NotificationTemplate>) => Promise<void>;
}> = ({ onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'email' as const,
    subject: '',
    body: '',
    variables: ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: formData.name,
        type: formData.type,
        subject: formData.subject || undefined,
        body: formData.body,
        variables: formData.variables.split(',').map(v => v.trim()).filter(Boolean),
        isActive: true
      });
    } finally {
      setSaving(false);
    }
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
        <h3 className="text-lg font-semibold text-white mb-4">Create Notification Template</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Template Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Type</label>
            <select
              value={formData.type}
              onChange={e => setFormData({ ...formData, type: e.target.value as any })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
            >
              <option value="email">Email</option>
              <option value="slack">Slack</option>
              <option value="webhook">Webhook</option>
              <option value="sms">SMS</option>
            </select>
          </div>
          {formData.type === 'email' && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Subject</label>
              <input
                type="text"
                value={formData.subject}
                onChange={e => setFormData({ ...formData, subject: e.target.value })}
                className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              />
            </div>
          )}
          <div>
            <label className="block text-sm text-gray-400 mb-1">Body</label>
            <textarea
              value={formData.body}
              onChange={e => setFormData({ ...formData, body: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white h-24"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Variables (comma-separated)</label>
            <input
              type="text"
              value={formData.variables}
              onChange={e => setFormData({ ...formData, variables: e.target.value })}
              className="w-full bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white"
              placeholder="alertTitle, alertMessage, timestamp"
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
              disabled={saving}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Template'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default AlertManagementCenter;
