import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, CheckCircle, AlertCircle, Plus, X, RefreshCw, Loader2,
  TestTube, Trash2, Send, ExternalLink, Info
} from 'lucide-react';
import { useEmailMarketingStore } from '../../stores/emailMarketingStore';
import type { GmailAccount } from '../../services/emailMarketingService';

const GmailAccountManager: React.FC = () => {
  const {
    gmailAccounts,
    gmailStatus,
    isConnectingGmail,
    isLoading,
    error,
    connectGmail,
    loadGmailAccounts,
    loadGmailStatus,
    disconnectGmailAccount,
    testGmailAccount,
    sendGmailTestEmail,
    clearError
  } = useEmailMarketingStore();

  const [testingAccountId, setTestingAccountId] = useState<string | null>(null);
  const [sendingTestId, setSendingTestId] = useState<string | null>(null);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [showTestEmailModal, setShowTestEmailModal] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, 'success' | 'failed' | null>>({});
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    loadGmailAccounts();
    loadGmailStatus();
  }, []);

  // Check for OAuth callback params in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gmailConnected = params.get('gmail_connected');
    const gmailError = params.get('gmail_error');

    if (gmailConnected || gmailError) {
      // Clear URL params
      window.history.replaceState({}, '', window.location.pathname);

      if (gmailConnected) {
        setNotification({ type: 'success', message: `Gmail account ${gmailConnected} connected successfully!` });
        loadGmailAccounts();
        loadGmailStatus();
      } else if (gmailError) {
        setNotification({ type: 'error', message: `Failed to connect Gmail: ${gmailError}` });
      }

      // Auto-dismiss notification after 5 seconds
      setTimeout(() => setNotification(null), 5000);
    }
  }, []);

  const handleConnectGmail = () => {
    connectGmail();
  };

  const handleDisconnect = async (accountId: string) => {
    if (confirm('Are you sure you want to disconnect this Gmail account?')) {
      await disconnectGmailAccount(accountId);
    }
  };

  const handleTestConnection = async (accountId: string) => {
    setTestingAccountId(accountId);
    setTestResults(prev => ({ ...prev, [accountId]: null }));

    const success = await testGmailAccount(accountId);
    setTestResults(prev => ({ ...prev, [accountId]: success ? 'success' : 'failed' }));
    setTestingAccountId(null);
  };

  const handleSendTestEmail = async (accountId: string) => {
    if (!testEmailAddress) return;

    setSendingTestId(accountId);
    const success = await sendGmailTestEmail(accountId, testEmailAddress);

    if (success) {
      setShowTestEmailModal(null);
      setTestEmailAddress('');
    }
    setSendingTestId(null);
  };

  const renderAccountCard = (account: GmailAccount) => (
    <motion.div
      key={account.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      className="glass-effect rounded-2xl p-6 border border-gray-700/50 hover:border-gray-600 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/5"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/25">
            <Mail className="w-7 h-7 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">{account.email}</h3>
            {account.displayName && (
              <p className="text-sm text-gray-400 mt-0.5">{account.displayName}</p>
            )}
          </div>
        </div>

        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
          account.isConnected
            ? 'bg-green-500/15 text-green-400 border border-green-500/30'
            : 'bg-red-500/15 text-red-400 border border-red-500/30'
        }`}>
          {account.isConnected ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          <span>{account.isConnected ? 'Connected' : 'Disconnected'}</span>
        </div>
      </div>

      {account.connectionError && (
        <div className="mb-5 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{account.connectionError}</span>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30">
          <div className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Daily Limit</div>
          <div className="text-xl font-bold text-white">{account.dailyLimit.toLocaleString()}</div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30">
          <div className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Sent Today</div>
          <div className="text-xl font-bold text-blue-400">{account.sentToday.toLocaleString()}</div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30">
          <div className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Remaining</div>
          <div className={`text-xl font-bold ${account.remainingCapacity > 0 ? 'text-green-400' : 'text-red-400'}`}>
            {account.remainingCapacity.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Usage progress bar */}
      <div className="mb-5">
        <div className="flex justify-between text-xs mb-2">
          <span className="text-gray-400">Daily Usage</span>
          <span className={`font-medium ${
            account.sentToday / account.dailyLimit > 0.9 ? 'text-red-400' :
            account.sentToday / account.dailyLimit > 0.7 ? 'text-amber-400' :
            'text-green-400'
          }`}>{Math.round((account.sentToday / account.dailyLimit) * 100)}%</span>
        </div>
        <div className="w-full bg-gray-700/50 rounded-full h-2.5 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, (account.sentToday / account.dailyLimit) * 100)}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={`h-full rounded-full ${
              account.sentToday / account.dailyLimit > 0.9 ? 'bg-gradient-to-r from-red-500 to-red-600' :
              account.sentToday / account.dailyLimit > 0.7 ? 'bg-gradient-to-r from-amber-500 to-amber-600' :
              'bg-gradient-to-r from-green-500 to-emerald-500'
            }`}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => handleTestConnection(account.id)}
            disabled={testingAccountId === account.id}
            className="px-3.5 py-2 bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 rounded-xl text-sm flex items-center gap-1.5 transition-all disabled:opacity-50 border border-blue-500/30"
          >
            {testingAccountId === account.id ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TestTube className="w-4 h-4" />
            )}
            <span className="font-medium">{testingAccountId === account.id ? 'Testing...' : 'Test'}</span>
          </button>

          <button
            onClick={() => setShowTestEmailModal(account.id)}
            className="px-3.5 py-2 bg-green-500/15 hover:bg-green-500/25 text-green-400 rounded-xl text-sm flex items-center gap-1.5 transition-all border border-green-500/30"
          >
            <Send className="w-4 h-4" />
            <span className="font-medium">Send Test</span>
          </button>

          <button
            onClick={() => handleDisconnect(account.id)}
            className="px-3.5 py-2 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-xl text-sm flex items-center gap-1.5 transition-all border border-red-500/30"
          >
            <Trash2 className="w-4 h-4" />
            <span className="font-medium">Disconnect</span>
          </button>
        </div>

        {account.lastUsedAt && (
          <span className="text-xs text-gray-500">
            Last used: {new Date(account.lastUsedAt).toLocaleDateString()}
          </span>
        )}
      </div>

      {/* Test Results */}
      {testResults[account.id] && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className={`mt-4 p-3 rounded-xl border flex items-center gap-2 ${
            testResults[account.id] === 'success'
              ? 'bg-green-500/10 border-green-500/30 text-green-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}
        >
          {testResults[account.id] === 'success' ?
            <CheckCircle className="w-4 h-4" /> :
            <AlertCircle className="w-4 h-4" />
          }
          <span className="text-sm font-medium">
            {testResults[account.id] === 'success' ? 'Connection verified successfully' : 'Connection test failed'}
          </span>
        </motion.div>
      )}
    </motion.div>
  );

  if (isLoading && gmailAccounts.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <span className="ml-3 text-gray-400">Loading Gmail accounts...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Enhanced Header */}
      <div className="glass-effect rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl shadow-lg shadow-red-500/25">
              <Mail className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white tracking-tight">Gmail Accounts</h2>
              <p className="text-gray-400 mt-1 text-sm">
                Connect Gmail accounts to send marketing emails directly from your clients' addresses
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => { loadGmailAccounts(); loadGmailStatus(); }}
              className="p-2.5 bg-gray-800/50 hover:bg-gray-700 text-gray-400 hover:text-white rounded-xl border border-gray-700 transition-all hover:scale-105"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              onClick={handleConnectGmail}
              disabled={isConnectingGmail}
              className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 text-white rounded-xl flex items-center gap-2 transition-all disabled:opacity-50 shadow-lg shadow-red-500/25 hover:shadow-red-500/40 hover:scale-105"
            >
              {isConnectingGmail ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span className="font-medium">{isConnectingGmail ? 'Connecting...' : 'Connect Gmail'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* OAuth Callback Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`p-4 rounded-xl border flex items-center justify-between ${
              notification.type === 'success'
                ? 'bg-green-500/10 border-green-500/30 text-green-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            <div className="flex items-center gap-3">
              {notification.type === 'success' ? (
                <div className="p-1.5 bg-green-500/20 rounded-lg">
                  <CheckCircle className="w-5 h-5" />
                </div>
              ) : (
                <div className="p-1.5 bg-red-500/20 rounded-lg">
                  <AlertCircle className="w-5 h-5" />
                </div>
              )}
              <span className="font-medium">{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center gap-3">
          <div className="p-1.5 bg-red-500/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-400" />
          </div>
          <span className="text-red-300 flex-1">{error}</span>
          <button onClick={clearError} className="p-1.5 hover:bg-red-500/20 rounded-lg text-red-400 hover:text-red-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Status Summary */}
      {gmailStatus && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-effect rounded-xl p-5 border border-gray-700/50"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Mail className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-white">{gmailStatus.connectedAccounts}</div>
            <div className="text-sm text-gray-400 mt-1">Connected Accounts</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-effect rounded-xl p-5 border border-gray-700/50"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Send className="w-5 h-5 text-blue-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-white">{gmailStatus.totalDailyCapacity.toLocaleString()}</div>
            <div className="text-sm text-gray-400 mt-1">Daily Capacity</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-effect rounded-xl p-5 border border-gray-700/50"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-green-400">{gmailStatus.totalRemainingCapacity.toLocaleString()}</div>
            <div className="text-sm text-gray-400 mt-1">Remaining Today</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-effect rounded-xl p-5 border border-gray-700/50"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2 rounded-lg ${gmailStatus.isConfigured ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                {gmailStatus.isConfigured ? (
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-400" />
                )}
              </div>
            </div>
            <div className={`text-3xl font-bold ${gmailStatus.isConfigured ? 'text-emerald-400' : 'text-red-400'}`}>
              {gmailStatus.isConfigured ? 'Ready' : 'Setup'}
            </div>
            <div className="text-sm text-gray-400 mt-1">System Status</div>
          </motion.div>
        </div>
      )}

      {/* Info box about Gmail limits */}
      <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-xl p-4 flex items-start gap-4">
        <div className="p-2 bg-blue-500/20 rounded-lg flex-shrink-0">
          <Info className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h4 className="text-blue-300 font-semibold mb-1">Gmail Sending Limits</h4>
          <p className="text-blue-300/70 text-sm leading-relaxed">
            Regular Gmail accounts: <span className="font-medium text-blue-200">500 emails/day</span>.
            Google Workspace accounts: <span className="font-medium text-blue-200">2,000 emails/day</span>.
            Emails are sent at ~1/second to avoid rate limiting.
          </p>
        </div>
      </div>

      {/* Account Cards */}
      {gmailAccounts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16 glass-effect rounded-2xl border border-gray-700/50"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-red-500/20 to-rose-500/20 rounded-2xl flex items-center justify-center mx-auto mb-5 border border-red-500/20">
            <Mail className="w-10 h-10 text-red-400" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">No Gmail Accounts Connected</h3>
          <p className="text-gray-400 mb-8 max-w-md mx-auto leading-relaxed">
            Connect a Gmail account to start sending marketing emails. Your clients can connect their own Gmail to send emails on their behalf.
          </p>
          <button
            onClick={handleConnectGmail}
            disabled={isConnectingGmail}
            className="px-8 py-3.5 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 text-white rounded-xl inline-flex items-center gap-2.5 transition-all shadow-lg shadow-red-500/25 hover:shadow-red-500/40 hover:scale-105"
          >
            {isConnectingGmail ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Mail className="w-5 h-5" />
                <span className="font-semibold">Connect Gmail Account</span>
                <ExternalLink className="w-4 h-4" />
              </>
            )}
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {gmailAccounts.map(renderAccountCard)}
        </div>
      )}

      {/* Test Email Modal */}
      <AnimatePresence>
        {showTestEmailModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowTestEmailModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="glass-effect border border-gray-700/50 rounded-2xl p-8 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-green-500/20 rounded-xl">
                    <Send className="w-5 h-5 text-green-400" />
                  </div>
                  <h2 className="text-xl font-bold text-white">Send Test Email</h2>
                </div>
                <button
                  onClick={() => setShowTestEmailModal(null)}
                  className="p-2 hover:bg-gray-700 rounded-xl transition-colors text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-300">
                    Send test email to:
                  </label>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={testEmailAddress}
                    onChange={(e) => setTestEmailAddress(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-xl text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 focus:outline-none transition-all placeholder-gray-500"
                  />
                </div>

                <div className="p-3 bg-gray-800/30 border border-gray-700/50 rounded-xl">
                  <p className="text-sm text-gray-400">
                    A test email will be sent from the connected Gmail account to verify everything is working correctly.
                  </p>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setShowTestEmailModal(null)}
                    className="px-5 py-2.5 text-gray-400 hover:text-white transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleSendTestEmail(showTestEmailModal)}
                    disabled={!testEmailAddress || sendingTestId === showTestEmailModal}
                    className="px-6 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-green-500/25 hover:shadow-green-500/40 font-medium"
                  >
                    {sendingTestId === showTestEmailModal && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{sendingTestId === showTestEmailModal ? 'Sending...' : 'Send Test Email'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GmailAccountManager;
