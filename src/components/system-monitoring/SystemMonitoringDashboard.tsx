/**
 * System Monitoring Dashboard
 *
 * Comprehensive dashboard for system health, metrics, logs, and backups.
 */

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSystemMonitoringStore } from '../../stores/systemMonitoringStore';

const SystemMonitoringDashboard: React.FC = () => {
  const {
    systemHealth,
    systemLogs,
    backups,
    systemMetrics,
    monitoringHealth,
    monitoringAlerts,
    healthCheck,
    logLevel,
    loading,
    error,
    activeTab,
    setActiveTab,
    setLogFilters,
    fetchAll,
    fetchSystemLogs,
    triggerBackup,
    restoreBackup,
    deleteBackup,
    acknowledgeAlert,
    startPolling,
    stopPolling,
    clearError
  } = useSystemMonitoringStore();

  useEffect(() => {
    fetchAll();
    startPolling(30000);
    return () => stopPolling();
  }, []);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'metrics', label: 'Metrics' },
    { id: 'logs', label: 'Logs' },
    { id: 'backups', label: 'Backups' },
    { id: 'services', label: 'Services' },
    { id: 'health', label: 'Health Check' }
  ] as const;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'online':
      case 'completed':
        return 'text-green-400 bg-green-500/20';
      case 'warning':
      case 'degraded':
      case 'in_progress':
        return 'text-yellow-400 bg-yellow-500/20';
      case 'critical':
      case 'unhealthy':
      case 'offline':
      case 'failed':
        return 'text-red-400 bg-red-500/20';
      default:
        return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getLogLevelColor = (level: string) => {
    switch (level) {
      case 'error': return 'text-red-400';
      case 'warn': return 'text-yellow-400';
      case 'info': return 'text-blue-400';
      case 'debug': return 'text-gray-400';
      default: return 'text-gray-300';
    }
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${mins}m`;
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Status Banner */}
      {systemHealth && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-lg p-4 border ${
            systemHealth.status === 'healthy' ? 'bg-green-500/10 border-green-500/30' :
            systemHealth.status === 'warning' ? 'bg-yellow-500/10 border-yellow-500/30' :
            'bg-red-500/10 border-red-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full ${
                systemHealth.status === 'healthy' ? 'bg-green-400' :
                systemHealth.status === 'warning' ? 'bg-yellow-400' : 'bg-red-400'
              } animate-pulse`} />
              <span className="text-white font-medium capitalize">
                System {systemHealth.status}
              </span>
            </div>
            <span className="text-gray-400 text-sm">
              Last updated: {new Date(systemHealth.lastUpdated).toLocaleTimeString()}
            </span>
          </div>
        </motion.div>
      )}

      {/* Resource Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">CPU Usage</p>
          <div className="flex items-end gap-2">
            <p className="text-2xl font-bold text-white">{systemHealth?.cpuUsage || 0}%</p>
          </div>
          <div className="mt-2 bg-dark-lighter rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                (systemHealth?.cpuUsage || 0) > 80 ? 'bg-red-500' :
                (systemHealth?.cpuUsage || 0) > 60 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${systemHealth?.cpuUsage || 0}%` }}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Memory Usage</p>
          <div className="flex items-end gap-2">
            <p className="text-2xl font-bold text-white">{systemHealth?.memoryUsage || 0}%</p>
          </div>
          <div className="mt-2 bg-dark-lighter rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                (systemHealth?.memoryUsage || 0) > 80 ? 'bg-red-500' :
                (systemHealth?.memoryUsage || 0) > 60 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${systemHealth?.memoryUsage || 0}%` }}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Disk Usage</p>
          <div className="flex items-end gap-2">
            <p className="text-2xl font-bold text-white">{systemHealth?.diskUsage || 0}%</p>
          </div>
          <div className="mt-2 bg-dark-lighter rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                (systemHealth?.diskUsage || 0) > 80 ? 'bg-red-500' :
                (systemHealth?.diskUsage || 0) > 60 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${systemHealth?.diskUsage || 0}%` }}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-lg p-4"
        >
          <p className="text-gray-400 text-sm">Uptime</p>
          <p className="text-2xl font-bold text-white">{systemHealth?.uptime || '0d 0h 0m'}</p>
          <p className="text-gray-500 text-xs mt-2">
            Node {systemHealth?.nodeVersion} on {systemHealth?.platform}
          </p>
        </motion.div>
      </div>

      {/* Active Alerts */}
      {monitoringAlerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-dark-card border border-dark-border rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Active Alerts</h3>
          <div className="space-y-3">
            {monitoringAlerts.filter(a => !a.acknowledged).slice(0, 5).map((alert, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 bg-dark-lighter rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    alert.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                    alert.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
                    alert.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-blue-500/20 text-blue-400'
                  }`}>
                    {alert.severity}
                  </span>
                  <span className="text-gray-300">{alert.message}</span>
                </div>
                <button
                  onClick={() => acknowledgeAlert(alert.type)}
                  className="text-purple-400 hover:text-purple-300 text-sm"
                >
                  Acknowledge
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Services Status */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-dark-card border border-dark-border rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Services Status</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {systemHealth?.services.map((service, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 p-3 bg-dark-lighter rounded-lg"
            >
              <span className={`w-2 h-2 rounded-full ${
                service.status === 'online' ? 'bg-green-400' :
                service.status === 'degraded' ? 'bg-yellow-400' : 'bg-red-400'
              }`} />
              <div>
                <p className="text-white text-sm font-medium">{service.name}</p>
                <p className={`text-xs capitalize ${
                  service.status === 'online' ? 'text-green-400' :
                  service.status === 'degraded' ? 'text-yellow-400' : 'text-red-400'
                }`}>
                  {service.status}
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );

  const renderMetrics = () => (
    <div className="space-y-6">
      {systemMetrics && (
        <>
          {/* Process Metrics */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-dark-card border border-dark-border rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Process Metrics</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-dark-lighter rounded-lg">
                <p className="text-gray-400 text-sm">PID</p>
                <p className="text-xl font-bold text-white">{systemMetrics.process.pid}</p>
              </div>
              <div className="p-4 bg-dark-lighter rounded-lg">
                <p className="text-gray-400 text-sm">Uptime</p>
                <p className="text-xl font-bold text-white">
                  {formatUptime(systemMetrics.process.uptime)}
                </p>
              </div>
              <div className="p-4 bg-dark-lighter rounded-lg">
                <p className="text-gray-400 text-sm">Heap Used</p>
                <p className="text-xl font-bold text-white">
                  {systemMetrics.process.memoryUsage.heapUsed} MB
                </p>
              </div>
              <div className="p-4 bg-dark-lighter rounded-lg">
                <p className="text-gray-400 text-sm">Heap Total</p>
                <p className="text-xl font-bold text-white">
                  {systemMetrics.process.memoryUsage.heapTotal} MB
                </p>
              </div>
            </div>
          </motion.div>

          {/* Memory Breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-dark-card border border-dark-border rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Memory Usage</h3>
            <div className="space-y-4">
              {[
                { label: 'RSS', value: systemMetrics.process.memoryUsage.rss },
                { label: 'Heap Total', value: systemMetrics.process.memoryUsage.heapTotal },
                { label: 'Heap Used', value: systemMetrics.process.memoryUsage.heapUsed },
                { label: 'External', value: systemMetrics.process.memoryUsage.external }
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">{item.label}</span>
                    <span className="text-white">{item.value} MB</span>
                  </div>
                  <div className="bg-dark-lighter rounded-full h-2">
                    <div
                      className="bg-purple-500 h-2 rounded-full"
                      style={{ width: `${Math.min((item.value / systemMetrics.process.memoryUsage.rss) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* System Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-dark-card border border-dark-border rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">System Information</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-gray-400 text-sm">Platform</p>
                <p className="text-white font-medium">{systemMetrics.system.platform}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Architecture</p>
                <p className="text-white font-medium">{systemMetrics.system.arch}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">CPUs</p>
                <p className="text-white font-medium">{systemMetrics.system.cpus}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Total Memory</p>
                <p className="text-white font-medium">{systemMetrics.system.totalMemory} GB</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Free Memory</p>
                <p className="text-white font-medium">{systemMetrics.system.freeMemory} GB</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Load Average</p>
                <p className="text-white font-medium">
                  {systemMetrics.system.loadAverage.map(l => l.toFixed(2)).join(', ')}
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );

  const renderLogs = () => (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-dark-card border border-dark-border rounded-lg p-4">
        <div className="flex items-center gap-4">
          <select
            value={logLevel}
            onChange={(e) => setLogFilters(e.target.value)}
            className="bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white text-sm"
          >
            <option value="all">All Levels</option>
            <option value="error">Error</option>
            <option value="warn">Warning</option>
            <option value="info">Info</option>
            <option value="debug">Debug</option>
          </select>
          <button
            onClick={fetchSystemLogs}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-dark-card border border-dark-border rounded-lg overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto">
          <table className="w-full">
            <thead className="bg-dark-lighter sticky top-0">
              <tr>
                <th className="p-3 text-left text-gray-400 text-sm font-medium w-48">Timestamp</th>
                <th className="p-3 text-left text-gray-400 text-sm font-medium w-24">Level</th>
                <th className="p-3 text-left text-gray-400 text-sm font-medium w-32">Source</th>
                <th className="p-3 text-left text-gray-400 text-sm font-medium">Message</th>
              </tr>
            </thead>
            <tbody className="font-mono text-sm">
              {systemLogs.map((log, idx) => (
                <tr key={idx} className="border-t border-dark-border hover:bg-dark-lighter/50">
                  <td className="p-3 text-gray-500">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="p-3">
                    <span className={`${getLogLevelColor(log.level)} uppercase text-xs font-semibold`}>
                      {log.level}
                    </span>
                  </td>
                  <td className="p-3 text-gray-400">{log.source}</td>
                  <td className="p-3 text-gray-300">{log.message}</td>
                </tr>
              ))}
              {systemLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-gray-500">
                    No logs found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderBackups = () => (
    <div className="space-y-4">
      {/* Actions */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Backup Management</h3>
        <button
          onClick={triggerBackup}
          disabled={loading.action}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
        >
          {loading.action ? 'Creating...' : 'Create Backup'}
        </button>
      </div>

      {/* Backup List */}
      <div className="grid gap-4">
        {backups.map((backup) => (
          <motion.div
            key={backup.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-dark-card border border-dark-border rounded-lg p-4"
          >
            <div className="flex justify-between items-center">
              <div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(backup.status)}`}>
                    {backup.status}
                  </span>
                  <span className="text-white font-medium">{backup.id}</span>
                  <span className="px-2 py-0.5 bg-dark-lighter rounded text-xs text-gray-400">
                    {backup.type}
                  </span>
                </div>
                <p className="text-gray-400 text-sm mt-1">
                  {new Date(backup.timestamp).toLocaleString()} - {backup.size}
                </p>
              </div>
              <div className="flex gap-2">
                {backup.status === 'completed' && (
                  <button
                    onClick={() => restoreBackup(backup.id)}
                    className="text-blue-400 hover:text-blue-300 text-sm"
                  >
                    Restore
                  </button>
                )}
                <button
                  onClick={() => deleteBackup(backup.id)}
                  className="text-red-400 hover:text-red-300 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        ))}
        {backups.length === 0 && (
          <div className="bg-dark-card border border-dark-border rounded-lg p-8 text-center text-gray-500">
            No backups found. Create your first backup above.
          </div>
        )}
      </div>
    </div>
  );

  const renderServices = () => (
    <div className="space-y-6">
      {healthCheck && (
        <>
          {/* Service Checks */}
          <div className="grid gap-4">
            {Object.entries(healthCheck.checks).map(([name, check]) => (
              <motion.div
                key={name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-dark-card border border-dark-border rounded-lg p-6"
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <span className={`w-3 h-3 rounded-full ${
                      check.status === 'healthy' ? 'bg-green-400' :
                      check.status === 'degraded' ? 'bg-yellow-400' : 'bg-red-400'
                    }`} />
                    <h4 className="text-white font-medium capitalize">{name}</h4>
                    <span className={`px-2 py-0.5 rounded text-xs ${getStatusColor(check.status)}`}>
                      {check.status}
                    </span>
                  </div>
                  {check.responseTime !== undefined && (
                    <span className="text-gray-400 text-sm">{check.responseTime}ms</span>
                  )}
                </div>
                {check.message && (
                  <p className="text-gray-400 text-sm mt-2">{check.message}</p>
                )}
                {check.details && (
                  <div className="mt-3 p-3 bg-dark-lighter rounded-lg">
                    <pre className="text-xs text-gray-400 overflow-x-auto">
                      {JSON.stringify(check.details, null, 2)}
                    </pre>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const renderHealthCheck = () => (
    <div className="space-y-6">
      {healthCheck && (
        <>
          {/* Overall Status */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-lg p-6 border ${
              healthCheck.status === 'healthy' ? 'bg-green-500/10 border-green-500/30' :
              healthCheck.status === 'degraded' ? 'bg-yellow-500/10 border-yellow-500/30' :
              'bg-red-500/10 border-red-500/30'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-white capitalize">
                  {healthCheck.status}
                </h3>
                <p className="text-gray-400">
                  Version {healthCheck.version} - Uptime: {formatUptime(healthCheck.uptime)}
                </p>
              </div>
              <span className="text-gray-400 text-sm">
                {new Date(healthCheck.timestamp).toLocaleString()}
              </span>
            </div>
          </motion.div>

          {/* Detailed Checks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(healthCheck.checks).map(([name, check]) => (
              <motion.div
                key={name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-dark-card border border-dark-border rounded-lg p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-white font-medium capitalize">{name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(check.status)}`}>
                    {check.status}
                  </span>
                </div>
                {check.responseTime !== undefined && (
                  <p className="text-gray-400 text-sm">Response: {check.responseTime}ms</p>
                )}
                {check.message && (
                  <p className="text-gray-500 text-sm mt-1">{check.message}</p>
                )}
              </motion.div>
            ))}
          </div>

          {/* Metrics (if verbose) */}
          {healthCheck.metrics && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-dark-card border border-dark-border rounded-lg p-6"
            >
              <h3 className="text-lg font-semibold text-white mb-4">Runtime Metrics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-gray-400 text-sm">RSS Memory</p>
                  <p className="text-white font-medium">
                    {Math.round(healthCheck.metrics.memoryUsage.rss / 1024 / 1024)} MB
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Heap Used</p>
                  <p className="text-white font-medium">
                    {Math.round(healthCheck.metrics.memoryUsage.heapUsed / 1024 / 1024)} MB
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">CPU Load (1m)</p>
                  <p className="text-white font-medium">
                    {healthCheck.metrics.cpuLoad[0]?.toFixed(2) || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">CPU Load (5m)</p>
                  <p className="text-white font-medium">
                    {healthCheck.metrics.cpuLoad[1]?.toFixed(2) || 'N/A'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">System Monitoring</h1>
          <p className="text-gray-400">Monitor system health, performance, and manage backups</p>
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
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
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
      {loading.systemHealth && activeTab === 'overview' && (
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
          {activeTab === 'overview' && !loading.systemHealth && renderOverview()}
          {activeTab === 'metrics' && renderMetrics()}
          {activeTab === 'logs' && renderLogs()}
          {activeTab === 'backups' && renderBackups()}
          {activeTab === 'services' && renderServices()}
          {activeTab === 'health' && renderHealthCheck()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default SystemMonitoringDashboard;
