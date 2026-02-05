import { motion } from 'framer-motion';
import { ArrowLeft, Activity, CheckCircle, Clock, AlertTriangle, Server, Database, Cloud, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Status Page
 */
const StatusPage = () => {
  const services = [
    {
      name: 'Web Application',
      status: 'operational',
      icon: Globe,
      uptime: '99.99%',
    },
    {
      name: 'API Services',
      status: 'operational',
      icon: Server,
      uptime: '99.98%',
    },
    {
      name: 'Database',
      status: 'operational',
      icon: Database,
      uptime: '99.99%',
    },
    {
      name: 'CDN & Media',
      status: 'operational',
      icon: Cloud,
      uptime: '99.97%',
    },
  ];

  const recentIncidents = [
    {
      date: 'Dec 15, 2025',
      title: 'Scheduled Maintenance',
      description: 'Planned database optimization completed successfully.',
      status: 'resolved',
      duration: '15 min',
    },
    {
      date: 'Dec 1, 2025',
      title: 'API Latency',
      description: 'Brief increase in API response times. Issue identified and resolved.',
      status: 'resolved',
      duration: '8 min',
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'operational':
        return 'text-green-400 bg-green-500/20';
      case 'degraded':
        return 'text-yellow-400 bg-yellow-500/20';
      case 'outage':
        return 'text-red-400 bg-red-500/20';
      default:
        return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'operational':
        return CheckCircle;
      case 'degraded':
        return AlertTriangle;
      case 'outage':
        return AlertTriangle;
      default:
        return Clock;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      {/* Header */}
      <div className="bg-gray-900/80 backdrop-blur-lg border-b border-purple-500/20">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center space-x-3">
            <Activity className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">System Status</h1>
          </div>
          <p className="text-gray-400 mt-2">Real-time status of Iverton AI services</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Overall Status */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <div className="p-8 bg-gray-800/50 rounded-2xl border border-green-500/30 text-center">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">All Systems Operational</h2>
            <p className="text-gray-400">Last updated: {new Date().toLocaleString()}</p>
          </div>
        </motion.section>

        {/* Services */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6">Services</h2>
          <div className="space-y-4">
            {services.map((service, index) => {
              const Icon = service.icon;
              const StatusIcon = getStatusIcon(service.status);
              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl border border-purple-500/20"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{service.name}</h3>
                      <p className="text-sm text-gray-400">Uptime: {service.uptime}</p>
                    </div>
                  </div>
                  <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${getStatusColor(service.status)}`}>
                    <StatusIcon className="w-4 h-4" />
                    <span className="text-sm font-medium capitalize">{service.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Uptime Chart Placeholder */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6">90-Day Uptime</h2>
          <div className="p-6 bg-gray-800/50 rounded-xl border border-purple-500/20">
            <div className="flex items-center justify-between mb-4">
              <span className="text-gray-400">Overall Uptime</span>
              <span className="text-2xl font-bold text-green-400">99.98%</span>
            </div>
            <div className="flex space-x-1">
              {Array.from({ length: 90 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 h-8 rounded-sm ${
                    i === 45 ? 'bg-yellow-500/50' : 'bg-green-500/50'
                  }`}
                  title={`Day ${90 - i}`}
                />
              ))}
            </div>
            <div className="flex justify-between mt-2 text-xs text-gray-500">
              <span>90 days ago</span>
              <span>Today</span>
            </div>
          </div>
        </motion.section>

        {/* Recent Incidents */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6">Recent Incidents</h2>
          <div className="space-y-4">
            {recentIncidents.map((incident, index) => (
              <div
                key={index}
                className="p-6 bg-gray-800/50 rounded-xl border border-purple-500/20"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-white">{incident.title}</h3>
                    <p className="text-sm text-gray-400">{incident.date}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-400">Duration: {incident.duration}</span>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 capitalize">
                      {incident.status}
                    </span>
                  </div>
                </div>
                <p className="text-gray-300">{incident.description}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Subscribe */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="text-center"
        >
          <div className="p-8 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl border border-purple-500/30">
            <h3 className="text-2xl font-bold text-white mb-4">Stay Informed</h3>
            <p className="text-gray-300 mb-6">
              Subscribe to receive notifications about system status and scheduled maintenance.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 rounded-lg bg-gray-800/50 border border-purple-500/30 text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
              />
              <button className="btn-primary whitespace-nowrap">
                Subscribe
              </button>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default StatusPage;
