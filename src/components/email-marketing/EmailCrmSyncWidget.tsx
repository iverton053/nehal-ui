/**
 * EmailCrmSyncWidget
 *
 * Widget for syncing email campaign engagement data to CRM contacts.
 * Updates contact activity and lead scores based on email opens/clicks.
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  RefreshCw,
  Users,
  Mail,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Clock,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { useEmailToCrm } from '../../hooks/useEmailToCrm';

interface EmailCrmSyncWidgetProps {
  campaignId?: string;
  compact?: boolean;
}

const EmailCrmSyncWidget: React.FC<EmailCrmSyncWidgetProps> = ({
  campaignId,
  compact = false,
}) => {
  const {
    loading,
    lastSyncedAt,
    syncEngagementToCrm,
    canSync,
  } = useEmailToCrm();

  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    contactsUpdated: number;
    eventsProcessed: number;
    leadScoreUpdates: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSync = async () => {
    setError(null);
    setSyncResult(null);

    const result = await syncEngagementToCrm(campaignId);

    if (result.success) {
      setSyncResult({
        success: true,
        contactsUpdated: result.contactsUpdated || 0,
        eventsProcessed: result.eventsProcessed || 0,
        leadScoreUpdates: result.leadScoreUpdates || 0,
      });
    } else {
      setError(result.error || 'Sync failed');
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  if (compact) {
    return (
      <button
        onClick={handleSync}
        disabled={loading || !canSync()}
        className="flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <RefreshCw className="w-4 h-4" />
        )}
        Sync to CRM
      </button>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/20 rounded-lg">
            <Users className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">CRM Sync</h3>
            <p className="text-sm text-gray-400">Sync email engagement to contacts</p>
          </div>
        </div>
      </div>

      {/* Last Sync Info */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <Clock className="w-4 h-4" />
        <span>Last sync: {formatDate(lastSyncedAt)}</span>
      </div>

      {/* Sync Result */}
      {syncResult && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg"
        >
          <div className="flex items-center gap-2 text-green-400 mb-2">
            <CheckCircle className="w-4 h-4" />
            <span className="font-medium">Sync Completed</span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div className="text-center">
              <div className="text-white font-semibold">{syncResult.contactsUpdated}</div>
              <div className="text-gray-400 text-xs">Contacts Updated</div>
            </div>
            <div className="text-center">
              <div className="text-white font-semibold">{syncResult.eventsProcessed}</div>
              <div className="text-gray-400 text-xs">Events Processed</div>
            </div>
            <div className="text-center">
              <div className="text-white font-semibold">{syncResult.leadScoreUpdates}</div>
              <div className="text-gray-400 text-xs">Score Updates</div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-400 text-sm"
        >
          <AlertCircle className="w-4 h-4" />
          {error}
        </motion.div>
      )}

      {/* What Gets Synced */}
      <div className="space-y-2 mb-4">
        <p className="text-xs text-gray-500 uppercase tracking-wide">What gets synced:</p>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <Mail className="w-3.5 h-3.5 text-blue-400" />
            <span>Email opens & clicks → Contact activity</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <TrendingUp className="w-3.5 h-3.5 text-green-400" />
            <span>Engagement → Lead score adjustments</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <ArrowRight className="w-3.5 h-3.5 text-yellow-400" />
            <span>Unsubscribes → Contact status updates</span>
          </div>
        </div>
      </div>

      {/* Sync Button */}
      <button
        onClick={handleSync}
        disabled={loading || !canSync()}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Syncing...
          </>
        ) : (
          <>
            <RefreshCw className="w-4 h-4" />
            Sync Email Engagement to CRM
          </>
        )}
      </button>

      {!canSync() && (
        <p className="text-xs text-gray-500 text-center mt-2">
          Please log in to sync engagement data
        </p>
      )}
    </div>
  );
};

export default EmailCrmSyncWidget;
