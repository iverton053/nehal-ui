/**
 * CRM Contact Panel
 *
 * Displays CRM contact information in the Communication Hub.
 * Shows lifecycle stage, lead score, recent activities, and quick actions.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Building,
  Mail,
  Phone,
  Tag,
  TrendingUp,
  Clock,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  Loader2,
  Database,
  Activity,
  Star,
  Bookmark,
  DollarSign,
  FileText,
  AlertTriangle,
  CreditCard,
  Receipt,
  Ban,
  RefreshCw
} from 'lucide-react';
import { communicationCrmSyncService, CRMContactContext } from '../../services/communicationCrmSyncService';

interface CRMContactPanelProps {
  clientId?: string;
  email?: string;
  contactId?: string;
  conversationId?: string;
  compact?: boolean;
  onLogConversation?: () => void;
}

const CRMContactPanel: React.FC<CRMContactPanelProps> = ({
  clientId,
  email,
  contactId,
  conversationId,
  compact = false,
  onLogConversation
}) => {
  const [contact, setContact] = useState<CRMContactContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(!compact);
  const [loggingConversation, setLoggingConversation] = useState(false);
  const [logSuccess, setLogSuccess] = useState(false);

  // Fetch CRM contact context
  useEffect(() => {
    const fetchContact = async () => {
      if (!clientId && !email && !contactId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const context = await communicationCrmSyncService.getContactContext({
          clientId,
          email,
          contactId
        });
        setContact(context);
      } catch (error) {
        console.error('Error fetching CRM contact:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchContact();
  }, [clientId, email, contactId]);

  // Log conversation to CRM
  const handleLogConversation = useCallback(async () => {
    if (!contact || !conversationId) return;

    setLoggingConversation(true);
    try {
      const result = await communicationCrmSyncService.onConversationCompleted({
        contactId: contact.contactId,
        conversationId,
        summary: 'Conversation logged from Communication Hub',
        outcome: 'completed'
      });

      if (result.success) {
        setLogSuccess(true);
        setTimeout(() => setLogSuccess(false), 3000);
        onLogConversation?.();
      }
    } catch (error) {
      console.error('Error logging conversation:', error);
    } finally {
      setLoggingConversation(false);
    }
  }, [contact, conversationId, onLogConversation]);

  // Get lifecycle stage color
  const getLifecycleColor = (stage?: string) => {
    switch (stage?.toLowerCase()) {
      case 'subscriber': return 'text-gray-400 bg-gray-500/20';
      case 'lead': return 'text-blue-400 bg-blue-500/20';
      case 'mql': return 'text-purple-400 bg-purple-500/20';
      case 'sql': return 'text-orange-400 bg-orange-500/20';
      case 'opportunity': return 'text-yellow-400 bg-yellow-500/20';
      case 'customer': return 'text-green-400 bg-green-500/20';
      case 'evangelist': return 'text-pink-400 bg-pink-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  // Get lead score color
  const getLeadScoreColor = (score?: number) => {
    if (!score) return 'text-gray-400';
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  // Format currency for financial activities
  const formatCurrency = (amount?: number, currency?: string) => {
    if (amount === undefined || amount === null) return null;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Get activity icon based on type and financial event
  const getActivityIcon = (activity: any) => {
    const type = activity.type;
    const financialType = activity.metadata?.financialEventType;

    // Financial event types
    if (financialType) {
      switch (financialType) {
        case 'invoice_sent':
          return <Mail className="w-3 h-3 text-blue-400" />;
        case 'invoice_paid':
        case 'payment_received':
          return <DollarSign className="w-3 h-3 text-green-400" />;
        case 'invoice_overdue':
          return <AlertTriangle className="w-3 h-3 text-red-400" />;
        case 'invoice_viewed':
          return <FileText className="w-3 h-3 text-purple-400" />;
        case 'invoice_cancelled':
          return <Ban className="w-3 h-3 text-gray-400" />;
        case 'payment_failed':
          return <AlertCircle className="w-3 h-3 text-red-400" />;
        case 'payment_refunded':
          return <RefreshCw className="w-3 h-3 text-orange-400" />;
        case 'invoice_created':
          return <Receipt className="w-3 h-3 text-purple-400" />;
      }
    }

    // Standard activity types
    switch (type) {
      case 'deal':
        return <DollarSign className="w-3 h-3 text-green-400" />;
      case 'task':
        return <AlertTriangle className="w-3 h-3 text-orange-400" />;
      case 'meeting':
        return <Clock className="w-3 h-3 text-purple-400" />;
      case 'email':
        return <Mail className="w-3 h-3 text-blue-400" />;
      case 'call':
        return <Phone className="w-3 h-3 text-cyan-400" />;
      case 'note':
        return <FileText className="w-3 h-3 text-gray-400" />;
      default:
        return <MessageSquare className="w-3 h-3 text-gray-400" />;
    }
  };

  // Get activity background color
  const getActivityBgColor = (activity: any) => {
    const financialType = activity.metadata?.financialEventType;

    if (financialType) {
      switch (financialType) {
        case 'invoice_paid':
        case 'payment_received':
          return 'bg-green-500/20';
        case 'invoice_overdue':
        case 'payment_failed':
          return 'bg-red-500/20';
        case 'invoice_sent':
          return 'bg-blue-500/20';
        case 'payment_refunded':
          return 'bg-orange-500/20';
        default:
          return 'bg-gray-600/50';
      }
    }
    return 'bg-gray-600/50';
  };

  // Check if activity is financial
  const isFinancialActivity = (activity: any) => {
    return activity.metadata?.financialEventType ||
           activity.metadata?.amount !== undefined ||
           activity.type === 'deal';
  };

  if (loading) {
    return (
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
        <div className="flex items-center justify-center py-4">
          <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
          <span className="ml-2 text-gray-400 text-sm">Loading CRM data...</span>
        </div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
        <div className="flex items-center space-x-3 text-gray-400">
          <Database className="w-5 h-5" />
          <span className="text-sm">No CRM contact linked</span>
        </div>
      </div>
    );
  }

  if (compact && !expanded) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-3"
      >
        <button
          onClick={() => setExpanded(true)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <p className="text-white text-sm font-medium">{contact.name}</p>
              <div className="flex items-center space-x-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${getLifecycleColor(contact.lifecycleStage)}`}>
                  {contact.lifecycleStage || 'Unknown'}
                </span>
                {contact.leadScore !== undefined && (
                  <span className={`text-xs ${getLeadScoreColor(contact.leadScore)}`}>
                    Score: {contact.leadScore}
                  </span>
                )}
              </div>
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-gray-400" />
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold">{contact.name}</h3>
              <p className="text-gray-400 text-sm">{contact.email}</p>
            </div>
          </div>
          {compact && (
            <button
              onClick={() => setExpanded(false)}
              className="p-1 text-gray-400 hover:text-white"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Contact Details */}
      <div className="p-4 space-y-4">
        {/* Quick Info */}
        <div className="grid grid-cols-2 gap-3">
          {contact.company && (
            <div className="flex items-center space-x-2 text-sm">
              <Building className="w-4 h-4 text-gray-500" />
              <span className="text-gray-300 truncate">{contact.company}</span>
            </div>
          )}
          {contact.phone && (
            <div className="flex items-center space-x-2 text-sm">
              <Phone className="w-4 h-4 text-gray-500" />
              <span className="text-gray-300">{contact.phone}</span>
            </div>
          )}
        </div>

        {/* Lifecycle & Score */}
        <div className="flex items-center space-x-3">
          <div className={`flex items-center space-x-1 px-3 py-1.5 rounded-full ${getLifecycleColor(contact.lifecycleStage)}`}>
            <TrendingUp className="w-3.5 h-3.5" />
            <span className="text-sm font-medium capitalize">
              {contact.lifecycleStage || 'Unknown'}
            </span>
          </div>
          {contact.leadScore !== undefined && (
            <div className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-gray-700/50">
              <Star className={`w-3.5 h-3.5 ${getLeadScoreColor(contact.leadScore)}`} />
              <span className={`text-sm font-medium ${getLeadScoreColor(contact.leadScore)}`}>
                {contact.leadScore}
              </span>
            </div>
          )}
          {contact.leadStatus && (
            <div className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-gray-700/50">
              <span className="text-sm text-gray-300 capitalize">{contact.leadStatus}</span>
            </div>
          )}
        </div>

        {/* Tags */}
        {contact.tags && contact.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {contact.tags.slice(0, 5).map((tag, index) => (
              <span
                key={index}
                className="flex items-center space-x-1 px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs"
              >
                <Tag className="w-3 h-3" />
                <span>{tag}</span>
              </span>
            ))}
            {contact.tags.length > 5 && (
              <span className="px-2 py-1 bg-gray-700/50 text-gray-400 rounded-full text-xs">
                +{contact.tags.length - 5} more
              </span>
            )}
          </div>
        )}

        {/* Recent Activities */}
        {contact.recentActivities && contact.recentActivities.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-gray-400 text-sm">
              <Activity className="w-4 h-4" />
              <span>Recent Activities</span>
            </div>
            <div className="space-y-2">
              {contact.recentActivities.slice(0, 3).map((activity, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-2 rounded-lg ${getActivityBgColor(activity)}`}
                >
                  <div className="flex items-center space-x-2">
                    <div className={`w-6 h-6 rounded flex items-center justify-center ${
                      isFinancialActivity(activity) ? 'bg-gray-700/50' : 'bg-gray-600/50'
                    }`}>
                      {getActivityIcon(activity)}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-gray-300 text-sm truncate max-w-[150px]">
                        {activity.subject}
                      </span>
                      {/* Show amount for financial activities */}
                      {isFinancialActivity(activity) && activity.metadata?.amount !== undefined && (
                        <span className={`text-xs font-medium ${
                          activity.metadata?.financialEventType === 'invoice_paid' ||
                          activity.metadata?.financialEventType === 'payment_received'
                            ? 'text-green-400'
                            : activity.metadata?.financialEventType === 'invoice_overdue' ||
                              activity.metadata?.financialEventType === 'payment_failed'
                            ? 'text-red-400'
                            : 'text-purple-400'
                        }`}>
                          {formatCurrency(activity.metadata.amount, activity.metadata.currency)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-gray-500 text-xs">
                      {activity.date ? new Date(activity.date).toLocaleDateString() : ''}
                    </span>
                    {/* Show invoice number if available */}
                    {activity.metadata?.invoiceNumber && (
                      <span className="text-gray-500 text-xs">
                        #{activity.metadata.invoiceNumber}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center space-x-2 pt-2 border-t border-gray-700/50">
          {conversationId && (
            <button
              onClick={handleLogConversation}
              disabled={loggingConversation}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                logSuccess
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30'
              }`}
            >
              {loggingConversation ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : logSuccess ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
              <span>{logSuccess ? 'Logged!' : 'Log to CRM'}</span>
            </button>
          )}
          <a
            href={`/crm/contacts/${contact.contactId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-2 px-3 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-lg text-sm transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View in CRM</span>
          </a>
        </div>
      </div>
    </motion.div>
  );
};

export default CRMContactPanel;
