import React from 'react';
import { motion } from 'framer-motion';
import {
  Mail,
  MailOpen,
  MousePointer,
  AlertCircle,
  X as XIcon,
  ExternalLink,
  Clock,
  TrendingUp,
  Eye
} from 'lucide-react';
import { format } from 'date-fns';

interface EmailActivity {
  id: string;
  type: 'sent' | 'opened' | 'clicked' | 'bounced' | 'unsubscribed';
  campaignId: string;
  campaignName: string;
  subject: string;
  timestamp: Date;
  metadata?: {
    clickedUrl?: string;
    openCount?: number;
    clickCount?: number;
    deviceType?: string;
    location?: string;
  };
}

interface EmailActivityTimelineProps {
  contactEmail: string;
  activities: EmailActivity[];
  engagementScore?: number;
  totalOpens?: number;
  totalClicks?: number;
}

const EmailActivityTimeline: React.FC<EmailActivityTimelineProps> = ({
  contactEmail,
  activities,
  engagementScore = 0,
  totalOpens = 0,
  totalClicks = 0
}) => {
  const getActivityIcon = (type: EmailActivity['type']) => {
    switch (type) {
      case 'sent':
        return <Mail className="w-4 h-4" />;
      case 'opened':
        return <MailOpen className="w-4 h-4" />;
      case 'clicked':
        return <MousePointer className="w-4 h-4" />;
      case 'bounced':
        return <AlertCircle className="w-4 h-4" />;
      case 'unsubscribed':
        return <XIcon className="w-4 h-4" />;
    }
  };

  const getActivityColor = (type: EmailActivity['type']) => {
    switch (type) {
      case 'sent':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'opened':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'clicked':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'bounced':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'unsubscribed':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    }
  };

  const getActivityLabel = (activity: EmailActivity) => {
    switch (activity.type) {
      case 'sent':
        return 'Email Sent';
      case 'opened':
        return activity.metadata?.openCount && activity.metadata.openCount > 1
          ? `Opened ${activity.metadata.openCount}x`
          : 'Email Opened';
      case 'clicked':
        return 'Clicked Link';
      case 'bounced':
        return 'Email Bounced';
      case 'unsubscribed':
        return 'Unsubscribed';
    }
  };

  if (activities.length === 0) {
    return (
      <div className="glass-effect rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Email Activity</h3>
        <div className="text-center py-8">
          <Mail className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400">No email activity yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Send an email campaign to this contact to see engagement
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-effect rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Email Activity</h3>
        <div className="flex items-center space-x-2 text-sm">
          <div className="px-2 py-1 bg-purple-500/10 border border-purple-500/30 rounded-lg text-purple-400">
            Score: {engagementScore}
          </div>
        </div>
      </div>

      {/* Engagement Summary */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-3">
          <div className="flex items-center space-x-2 text-gray-400 text-xs mb-1">
            <Mail className="w-3 h-3" />
            <span>Sent</span>
          </div>
          <div className="text-xl font-bold text-white">{activities.filter(a => a.type === 'sent').length}</div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-3">
          <div className="flex items-center space-x-2 text-gray-400 text-xs mb-1">
            <MailOpen className="w-3 h-3" />
            <span>Opens</span>
          </div>
          <div className="text-xl font-bold text-green-400">{totalOpens}</div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-3">
          <div className="flex items-center space-x-2 text-gray-400 text-xs mb-1">
            <MousePointer className="w-3 h-3" />
            <span>Clicks</span>
          </div>
          <div className="text-xl font-bold text-purple-400">{totalClicks}</div>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {activities.map((activity, index) => (
          <motion.div
            key={activity.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="relative pl-8 pb-3"
          >
            {/* Timeline Line */}
            {index < activities.length - 1 && (
              <div className="absolute left-3 top-8 bottom-0 w-0.5 bg-gray-700" />
            )}

            {/* Activity Icon */}
            <div
              className={`absolute left-0 top-1 w-6 h-6 rounded-full border flex items-center justify-center ${getActivityColor(
                activity.type
              )}`}
            >
              {getActivityIcon(activity.type)}
            </div>

            {/* Activity Content */}
            <div className="bg-gray-800/30 rounded-lg p-3 border border-gray-700/50 hover:border-gray-600/50 transition-colors">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-medium text-white text-sm">{getActivityLabel(activity)}</div>
                  <div className="text-xs text-gray-400 mt-1">{activity.campaignName}</div>
                </div>
                <div className="flex items-center text-xs text-gray-500">
                  <Clock className="w-3 h-3 mr-1" />
                  {format(activity.timestamp, 'MMM d, h:mm a')}
                </div>
              </div>

              <div className="text-sm text-gray-300 mb-2">{activity.subject}</div>

              {/* Metadata */}
              {activity.metadata && (
                <div className="flex items-center space-x-3 text-xs text-gray-400 mt-2">
                  {activity.metadata.clickedUrl && (
                    <div className="flex items-center space-x-1">
                      <ExternalLink className="w-3 h-3" />
                      <a
                        href={activity.metadata.clickedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-purple-400 transition-colors truncate max-w-xs"
                      >
                        {activity.metadata.clickedUrl}
                      </a>
                    </div>
                  )}
                  {activity.metadata.deviceType && (
                    <span className="px-2 py-0.5 bg-gray-700 rounded">
                      {activity.metadata.deviceType}
                    </span>
                  )}
                  {activity.metadata.location && (
                    <span className="px-2 py-0.5 bg-gray-700 rounded">
                      {activity.metadata.location}
                    </span>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* View in Email Marketing */}
      <button className="w-full mt-4 px-4 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors flex items-center justify-center space-x-2 text-sm">
        <Eye className="w-4 h-4" />
        <span>View Full Email Analytics</span>
      </button>
    </div>
  );
};

export default EmailActivityTimeline;
