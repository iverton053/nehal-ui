// ============================================
// CONNECTED INBOXES COMPONENT
// Manage Gmail/Outlook inbox connections
// ============================================

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Inbox,
  Mail,
  Plus,
  Settings,
  Trash2,
  Play,
  Pause,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Clock,
  Thermometer,
  Send,
  RefreshCw,
  ExternalLink,
  SkipForward,
  TestTube,
  X
} from 'lucide-react';
import { useColdEmailStore } from '../../stores/coldEmailStore';
import { ConnectedInbox, WarmupInfo } from '../../types/coldEmail';

// Gmail and Outlook icons as simple components
const GmailIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
    <path d="M22 6L12 13L2 6V4L12 11L22 4V6Z" fill="#EA4335"/>
    <path d="M22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6L12 13L22 6Z" fill="#34A853"/>
    <path d="M2 6V18C2 19.1 2.9 20 4 20H12V13L2 6Z" fill="#4285F4"/>
    <path d="M22 6V18C22 19.1 21.1 20 20 20H12V13L22 6Z" fill="#FBBC05"/>
  </svg>
);

const OutlookIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
    <path d="M24 7.387v10.478c0 .23-.08.424-.238.576-.158.152-.352.228-.584.228h-8.178v-7.5l3.875 2.625 5.125-3.875V7.387z" fill="#0072C6"/>
    <path d="M24 6.75v.637l-5.125 3.875L15 8.637V5.25h8.178c.232 0 .426.076.584.228.158.152.238.346.238.576v.696z" fill="#0072C6"/>
    <path d="M15 5.25v3.387l-1.5 1.125L9 6.637V3h5.178c.232 0 .426.076.584.228.158.152.238.346.238.576v1.446z" fill="#0072C6"/>
    <path d="M9 3v3.637l-4.5 3.375-4.5-3.375V4.5c0-.414.336-.75.75-.75H9z" fill="#0072C6"/>
    <path d="M9 6.637v12.113c0 .232-.076.426-.228.584-.152.158-.346.238-.576.238H.75c-.414 0-.75-.336-.75-.75v-12L4.5 10.012 9 6.637z" fill="#0072C6"/>
  </svg>
);

interface TestEmailModalProps {
  inbox: ConnectedInbox;
  onClose: () => void;
  onTest: (data: { toEmail: string; subject: string; htmlContent: string; fromName: string }) => void;
}

const TestEmailModal: React.FC<TestEmailModalProps> = ({ inbox, onClose, onTest }) => {
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('Test email from Cold Email System');
  const [content, setContent] = useState('<p>This is a test email to verify your inbox connection.</p>');
  const [fromName, setFromName] = useState(inbox.displayName || inbox.email.split('@')[0]);
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    await onTest({ toEmail, subject, htmlContent: content, fromName });
    setIsSending(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-800 rounded-xl w-full max-w-md p-6 border border-gray-700"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Send Test Email</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">From</label>
            <input
              type="text"
              value={inbox.email}
              disabled
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-400"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">From Name</label>
            <input
              type="text"
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">To Email</label>
            <input
              type="email"
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              placeholder="recipient@example.com"
              required
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Content (HTML)</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending || !toEmail}
              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-500 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Test
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const ConnectedInboxes: React.FC = () => {
  const {
    inboxes,
    config,
    isConnecting,
    loadInboxes,
    connectGmail,
    connectOutlook,
    updateInbox,
    disconnectInbox,
    testInbox,
    startWarmup,
    skipWarmup,
    resumeInbox
  } = useColdEmailStore();

  const [selectedInbox, setSelectedInbox] = useState<ConnectedInbox | null>(null);
  const [showTestModal, setShowTestModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleConnect = async (provider: 'gmail' | 'outlook') => {
    if (provider === 'gmail') {
      await connectGmail();
    } else {
      await connectOutlook();
    }
  };

  const handleDisconnect = async (inboxId: string) => {
    if (confirm('Are you sure you want to disconnect this inbox? This will stop all campaigns using this inbox.')) {
      setActionLoading(inboxId);
      await disconnectInbox(inboxId);
      setActionLoading(null);
    }
  };

  const handleToggleActive = async (inbox: ConnectedInbox) => {
    setActionLoading(inbox.id);
    await updateInbox(inbox.id, { isActive: !inbox.isActive });
    setActionLoading(null);
  };

  const handleStartWarmup = async (inboxId: string) => {
    setActionLoading(inboxId);
    await startWarmup(inboxId);
    setActionLoading(null);
  };

  const handleSkipWarmup = async (inboxId: string) => {
    if (confirm('Skip warmup? This is risky for new inboxes and may lead to deliverability issues.')) {
      setActionLoading(inboxId);
      await skipWarmup(inboxId);
      setActionLoading(null);
    }
  };

  const handleResume = async (inboxId: string) => {
    setActionLoading(inboxId);
    await resumeInbox(inboxId);
    setActionLoading(null);
  };

  const handleTest = async (data: { toEmail: string; subject: string; htmlContent: string; fromName: string }) => {
    if (!selectedInbox) return;
    const result = await testInbox(selectedInbox.id, data);
    setTestResult({
      success: result.success,
      message: result.success ? 'Test email sent successfully!' : result.error || 'Failed to send test email'
    });
    setTimeout(() => setTestResult(null), 5000);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-400 bg-green-500/20';
      case 'warning': return 'text-yellow-400 bg-yellow-500/20';
      case 'paused': return 'text-red-400 bg-red-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getWarmupColor = (status: string) => {
    switch (status) {
      case 'warm': return 'text-green-400';
      case 'warming': return 'text-yellow-400';
      case 'new': return 'text-blue-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Test Result Toast */}
      <AnimatePresence>
        {testResult && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg ${
              testResult.success ? 'bg-green-500/20 border border-green-500/30 text-green-400' : 'bg-red-500/20 border border-red-500/30 text-red-400'
            }`}
          >
            <div className="flex items-center gap-2">
              {testResult.success ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              {testResult.message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Connect New Inbox */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-purple-400" />
          Connect New Inbox
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          Connect your Gmail or Outlook inbox to start sending cold emails. Your emails are sent directly from your inbox.
        </p>
        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => handleConnect('gmail')}
            disabled={isConnecting || !config?.gmail}
            className={`flex items-center gap-3 px-6 py-3 rounded-lg transition-colors ${
              config?.gmail
                ? 'bg-white hover:bg-gray-100 text-gray-800'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            <GmailIcon />
            <span className="font-medium">Connect Gmail</span>
            {!config?.gmail && <span className="text-xs">(Not configured)</span>}
          </button>
          <button
            onClick={() => handleConnect('outlook')}
            disabled={isConnecting || !config?.outlook}
            className={`flex items-center gap-3 px-6 py-3 rounded-lg transition-colors ${
              config?.outlook
                ? 'bg-[#0078D4] hover:bg-[#006CBC] text-white'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            <OutlookIcon />
            <span className="font-medium">Connect Outlook</span>
            {!config?.outlook && <span className="text-xs">(Not configured)</span>}
          </button>
        </div>
      </motion.div>

      {/* Connected Inboxes List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Inbox className="w-5 h-5 text-purple-400" />
            Connected Inboxes
          </h3>
          <button
            onClick={() => loadInboxes()}
            className="p-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {inboxes.length === 0 ? (
          <div className="text-center py-12">
            <Inbox className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h4 className="text-xl font-medium text-white mb-2">No Inboxes Connected</h4>
            <p className="text-gray-400 max-w-md mx-auto">
              Connect your Gmail or Outlook inbox above to start sending cold emails with safety guardrails.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {inboxes.map((inbox, index) => (
              <motion.div
                key={inbox.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-gray-700/30 rounded-xl p-4 border border-gray-600/50"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    {/* Provider Icon */}
                    <div className="p-3 bg-gray-700 rounded-lg">
                      {inbox.provider === 'gmail' ? <GmailIcon /> : <OutlookIcon />}
                    </div>

                    {/* Inbox Info */}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-white font-medium">{inbox.email}</h4>
                        {inbox.displayName && (
                          <span className="text-gray-400 text-sm">({inbox.displayName})</span>
                        )}
                      </div>

                      {/* Status Badges */}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {/* Health Status */}
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${getStatusColor(inbox.health.status)}`}>
                          {inbox.health.status === 'healthy' ? <CheckCircle className="w-3 h-3" /> :
                           inbox.health.status === 'warning' ? <AlertTriangle className="w-3 h-3" /> :
                           <AlertCircle className="w-3 h-3" />}
                          {inbox.health.status.charAt(0).toUpperCase() + inbox.health.status.slice(1)}
                        </span>

                        {/* Warmup Status */}
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-gray-600/50 ${getWarmupColor(inbox.warmup.status)}`}>
                          <Thermometer className="w-3 h-3" />
                          {inbox.warmup.status === 'warming' ? `Day ${inbox.warmup.currentDay}` : inbox.warmup.status}
                        </span>

                        {/* Active Status */}
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${
                          inbox.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-600/50 text-gray-400'
                        }`}>
                          {inbox.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-4 mt-3 text-sm">
                        <div className="flex items-center gap-1 text-gray-400">
                          <Send className="w-4 h-4" />
                          <span>{inbox.limits.sentToday}/{inbox.limits.dailyLimit} today</span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-400">
                          <span>Bounce rate: {(inbox.health.bounceRate * 100).toFixed(1)}%</span>
                        </div>
                      </div>

                      {/* Pause Reason */}
                      {inbox.health.pauseReason && (
                        <div className="mt-2 text-sm text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4" />
                          {inbox.health.pauseReason}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {/* Test Email */}
                    <button
                      onClick={() => {
                        setSelectedInbox(inbox);
                        setShowTestModal(true);
                      }}
                      className="p-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
                      title="Send test email"
                    >
                      <TestTube className="w-4 h-4" />
                    </button>

                    {/* Warmup Actions */}
                    {inbox.warmup.status === 'new' && (
                      <button
                        onClick={() => handleStartWarmup(inbox.id)}
                        disabled={actionLoading === inbox.id}
                        className="p-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors"
                        title="Start warmup"
                      >
                        <Thermometer className="w-4 h-4" />
                      </button>
                    )}
                    {inbox.warmup.status === 'warming' && (
                      <button
                        onClick={() => handleSkipWarmup(inbox.id)}
                        disabled={actionLoading === inbox.id}
                        className="p-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
                        title="Skip warmup (risky)"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                    )}

                    {/* Resume if paused */}
                    {inbox.health.status === 'paused' && (
                      <button
                        onClick={() => handleResume(inbox.id)}
                        disabled={actionLoading === inbox.id}
                        className="p-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                        title="Resume inbox"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}

                    {/* Toggle Active */}
                    <button
                      onClick={() => handleToggleActive(inbox)}
                      disabled={actionLoading === inbox.id}
                      className={`p-2 rounded-lg transition-colors ${
                        inbox.isActive
                          ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30'
                          : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                      }`}
                      title={inbox.isActive ? 'Deactivate' : 'Activate'}
                    >
                      {inbox.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>

                    {/* Disconnect */}
                    <button
                      onClick={() => handleDisconnect(inbox.id)}
                      disabled={actionLoading === inbox.id}
                      className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                      title="Disconnect inbox"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Warmup Progress Bar */}
                {inbox.warmup.status === 'warming' && (
                  <div className="mt-4 pt-4 border-t border-gray-600/50">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-400">Warmup Progress</span>
                      <span className="text-yellow-400">Day {inbox.warmup.currentDay} of 30</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-yellow-500 h-2 rounded-full transition-all"
                        style={{ width: `${(inbox.warmup.currentDay / 30) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Warmup Schedule Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Thermometer className="w-5 h-5 text-yellow-400" />
          Warmup Schedule
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          New inboxes go through a warmup period to build sender reputation. Here's the schedule:
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { days: '1-3', limit: 10 },
            { days: '4-7', limit: 20 },
            { days: '8-14', limit: 30 },
            { days: '15-21', limit: 50 },
            { days: '22-30', limit: 75 },
            { days: '31+', limit: 100 }
          ].map((stage, index) => (
            <div key={index} className="bg-gray-700/30 rounded-lg p-3 text-center">
              <p className="text-sm text-gray-400">Day {stage.days}</p>
              <p className="text-xl font-bold text-white">{stage.limit}</p>
              <p className="text-xs text-gray-500">emails/day</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Test Email Modal */}
      <AnimatePresence>
        {showTestModal && selectedInbox && (
          <TestEmailModal
            inbox={selectedInbox}
            onClose={() => {
              setShowTestModal(false);
              setSelectedInbox(null);
            }}
            onTest={handleTest}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default ConnectedInboxes;
