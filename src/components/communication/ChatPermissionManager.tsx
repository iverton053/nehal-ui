/**
 * Chat Permission Manager Component
 *
 * Admin/Manager interface for controlling which team members
 * can communicate with which clients.
 *
 * Features:
 * - Quick rules (allow all / restrict individually / deny all)
 * - Role-based rules
 * - Individual permission matrix
 * - Pending clients management
 * - Permission history
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import {
  Shield,
  Users,
  UserCheck,
  UserX,
  Check,
  X,
  Lock,
  Unlock,
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  Building2,
  Mail,
  Loader2,
  Settings,
  History,
  Bell,
} from 'lucide-react';
import { useChatPermissionStore } from '../../stores/chatPermissionStore';
import { useCommunicationBridge, Contact } from '../../hooks/useCommunicationBridge';
import {
  ChatPermission,
  ChatPermissionRule,
  ChatPermissionRuleType,
  TeamMemberRole,
} from '../../types/chatPermission';
import { EnhancedBadge } from '../ui/EnhancedVisualHierarchy';

interface ChatPermissionManagerProps {
  onClose?: () => void;
}

const ChatPermissionManager: React.FC<ChatPermissionManagerProps> = ({ onClose }) => {
  // Store state
  const {
    permissions,
    rules,
    pendingClients,
    stats,
    isLoading,
    error,
    fetchPermissions,
    fetchRules,
    fetchPendingClients,
    fetchStats,
    grantPermission,
    bulkGrantPermissions,
    revokePermission,
    setGlobalMode,
    createRule,
    updateRule,
    deleteRule,
    clearError,
  } = useChatPermissionStore();

  // Bridge for contacts
  const {
    getTeamContacts,
    getClientContacts,
    currentUser,
    isAdmin,
  } = useCommunicationBridge();

  // Local state
  const [activeTab, setActiveTab] = useTabState<'quick' | 'roles' | 'individual' | 'pending' | 'history'>('chat-permission-manager-tab', 'quick');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [expandedRoles, setExpandedRoles] = useState<Set<TeamMemberRole>>(new Set());

  // Contacts
  const teamContacts = useMemo(() => getTeamContacts(), [getTeamContacts]);
  const clientContacts = useMemo(() => getClientContacts(), [getClientContacts]);

  // Get current global mode from rules
  const currentGlobalMode = useMemo((): ChatPermissionRuleType => {
    const globalRule = rules.find(r => r.isActive && (r.ruleType === 'allow_all' || r.ruleType === 'deny_all'));
    return globalRule?.ruleType || 'restrict_individual';
  }, [rules]);

  // Load data on mount
  useEffect(() => {
    fetchPermissions();
    fetchRules();
    fetchPendingClients();
    fetchStats();
  }, [fetchPermissions, fetchRules, fetchPendingClients, fetchStats]);

  // Clear success message after 3 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Filter contacts by search
  const filteredTeamContacts = useMemo(() => {
    if (!searchTerm) return teamContacts;
    const lower = searchTerm.toLowerCase();
    return teamContacts.filter(c =>
      c.name.toLowerCase().includes(lower) ||
      c.email.toLowerCase().includes(lower) ||
      c.department?.toLowerCase().includes(lower)
    );
  }, [teamContacts, searchTerm]);

  const filteredClientContacts = useMemo(() => {
    if (!searchTerm) return clientContacts;
    const lower = searchTerm.toLowerCase();
    return clientContacts.filter(c =>
      c.name.toLowerCase().includes(lower) ||
      c.email.toLowerCase().includes(lower) ||
      c.company?.toLowerCase().includes(lower)
    );
  }, [clientContacts, searchTerm]);

  // Check if a member has permission to chat with a client
  const hasPermission = useCallback((memberId: string, clientId: string): boolean => {
    return permissions.some(
      p => p.teamMemberId === memberId && p.clientId === clientId && !p.revokedAt
    );
  }, [permissions]);

  // Handle global mode change
  const handleGlobalModeChange = async (mode: 'allow_all' | 'restrict_individual' | 'deny_all') => {
    setIsSubmitting(true);
    const success = await setGlobalMode(mode);
    setIsSubmitting(false);
    if (success) {
      setSuccessMessage(`Permission mode set to "${mode.replace(/_/g, ' ')}"`);
    }
  };

  // Handle individual permission toggle
  const handleTogglePermission = async (memberId: string, clientId: string) => {
    setIsSubmitting(true);

    if (hasPermission(memberId, clientId)) {
      // Find and revoke permission
      const permission = permissions.find(
        p => p.teamMemberId === memberId && p.clientId === clientId && !p.revokedAt
      );
      if (permission) {
        await revokePermission(permission.id);
        setSuccessMessage('Permission revoked');
      }
    } else {
      // Grant permission
      await grantPermission(memberId, clientId);
      setSuccessMessage('Permission granted');
    }

    setIsSubmitting(false);
  };

  // Handle bulk grant
  const handleBulkGrant = async () => {
    if (selectedMembers.length === 0 || selectedClients.length === 0) return;

    setIsSubmitting(true);
    const success = await bulkGrantPermissions(selectedMembers, selectedClients);
    setIsSubmitting(false);

    if (success) {
      setSuccessMessage(`Granted ${selectedMembers.length * selectedClients.length} permissions`);
      setSelectedMembers([]);
      setSelectedClients([]);
    }
  };

  // Handle grant all pending clients to all members
  const handleGrantAllPending = async () => {
    if (pendingClients.length === 0 || teamContacts.length === 0) return;

    setIsSubmitting(true);
    const memberIds = teamContacts.map(m => m.id);
    const clientIds = pendingClients.map(c => c.id);
    const success = await bulkGrantPermissions(memberIds, clientIds);
    setIsSubmitting(false);

    if (success) {
      setSuccessMessage(`Configured permissions for ${pendingClients.length} pending clients`);
    }
  };

  // Render quick rules tab
  const renderQuickRulesTab = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <Shield className="w-12 h-12 text-purple-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Permission Mode</h3>
        <p className="text-gray-400">Choose how team members can communicate with clients</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Allow All */}
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleGlobalModeChange('allow_all')}
          disabled={isSubmitting}
          className={`relative overflow-hidden p-6 rounded-xl border-2 transition-all ${
            currentGlobalMode === 'allow_all'
              ? 'border-green-500/60 bg-gradient-to-br from-green-500/15 to-green-600/5 shadow-lg shadow-green-500/10'
              : 'border-gray-700/50 bg-gradient-to-br from-gray-800/60 to-gray-900/40 hover:border-green-500/40'
          }`}
        >
          <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            currentGlobalMode === 'allow_all'
              ? 'bg-gradient-to-br from-green-500/30 to-green-600/20'
              : 'bg-gray-800/60'
          }`}>
            <Unlock className={`w-7 h-7 ${
              currentGlobalMode === 'allow_all' ? 'text-green-400' : 'text-gray-400'
            }`} />
          </div>
          <h4 className="text-white font-semibold mb-2">Allow All</h4>
          <p className="text-gray-400 text-sm">
            All team members can chat with all clients without restrictions
          </p>
          {currentGlobalMode === 'allow_all' && (
            <EnhancedBadge variant="success" className="mt-4">Active</EnhancedBadge>
          )}
        </motion.button>

        {/* Restrict Individual */}
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleGlobalModeChange('restrict_individual')}
          disabled={isSubmitting}
          className={`relative overflow-hidden p-6 rounded-xl border-2 transition-all ${
            currentGlobalMode === 'restrict_individual'
              ? 'border-amber-500/60 bg-gradient-to-br from-amber-500/15 to-amber-600/5 shadow-lg shadow-amber-500/10'
              : 'border-gray-700/50 bg-gradient-to-br from-gray-800/60 to-gray-900/40 hover:border-amber-500/40'
          }`}
        >
          <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            currentGlobalMode === 'restrict_individual'
              ? 'bg-gradient-to-br from-amber-500/30 to-amber-600/20'
              : 'bg-gray-800/60'
          }`}>
            <Settings className={`w-7 h-7 ${
              currentGlobalMode === 'restrict_individual' ? 'text-amber-400' : 'text-gray-400'
            }`} />
          </div>
          <h4 className="text-white font-semibold mb-2">Individual Permissions</h4>
          <p className="text-gray-400 text-sm">
            Each team member needs explicit permission for each client
          </p>
          {currentGlobalMode === 'restrict_individual' && (
            <EnhancedBadge variant="warning" className="mt-4">Active</EnhancedBadge>
          )}
        </motion.button>

        {/* Deny All */}
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleGlobalModeChange('deny_all')}
          disabled={isSubmitting}
          className={`relative overflow-hidden p-6 rounded-xl border-2 transition-all ${
            currentGlobalMode === 'deny_all'
              ? 'border-red-500/60 bg-gradient-to-br from-red-500/15 to-red-600/5 shadow-lg shadow-red-500/10'
              : 'border-gray-700/50 bg-gradient-to-br from-gray-800/60 to-gray-900/40 hover:border-red-500/40'
          }`}
        >
          <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            currentGlobalMode === 'deny_all'
              ? 'bg-gradient-to-br from-red-500/30 to-red-600/20'
              : 'bg-gray-800/60'
          }`}>
            <Lock className={`w-7 h-7 ${
              currentGlobalMode === 'deny_all' ? 'text-red-400' : 'text-gray-400'
            }`} />
          </div>
          <h4 className="text-white font-semibold mb-2">Deny All</h4>
          <p className="text-gray-400 text-sm">
            Only admins can chat with clients (most restrictive)
          </p>
          {currentGlobalMode === 'deny_all' && (
            <EnhancedBadge variant="error" className="mt-4">Active</EnhancedBadge>
          )}
        </motion.button>
      </div>

      {/* Stats summary */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-gray-700/50">
          <div className="bg-gradient-to-br from-gray-800/40 to-gray-900/20 rounded-xl p-4 text-center border border-gray-700/30">
            <p className="text-2xl font-bold text-white">{stats.totalTeamMembers}</p>
            <p className="text-gray-400 text-sm mt-1">Team Members</p>
          </div>
          <div className="bg-gradient-to-br from-gray-800/40 to-gray-900/20 rounded-xl p-4 text-center border border-gray-700/30">
            <p className="text-2xl font-bold text-white">{stats.totalClients}</p>
            <p className="text-gray-400 text-sm mt-1">Clients</p>
          </div>
          <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-xl p-4 text-center border border-green-500/20">
            <p className="text-2xl font-bold text-green-400">{stats.activePermissions}</p>
            <p className="text-gray-400 text-sm mt-1">Active Permissions</p>
          </div>
          <div className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 rounded-xl p-4 text-center border border-amber-500/20">
            <p className="text-2xl font-bold text-amber-400">{stats.pendingClients}</p>
            <p className="text-gray-400 text-sm mt-1">Pending Clients</p>
          </div>
        </div>
      )}
    </div>
  );

  // Render role-based rules tab
  const renderRoleRulesTab = () => {
    const roles: TeamMemberRole[] = ['admin', 'manager', 'member', 'viewer'];

    return (
      <div className="space-y-4">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-2">Role-Based Permissions</h3>
          <p className="text-gray-400 text-sm">
            Grant permissions to all members of a specific role
          </p>
        </div>

        {roles.map(role => {
          const roleRule = rules.find(r =>
            r.ruleType === 'allow_by_role' &&
            r.teamMemberRoles?.includes(role) &&
            r.isActive
          );
          const isExpanded = expandedRoles.has(role);

          return (
            <div key={role} className="border border-gray-700 rounded-lg overflow-hidden">
              <button
                onClick={() => {
                  const newExpanded = new Set(expandedRoles);
                  if (isExpanded) {
                    newExpanded.delete(role);
                  } else {
                    newExpanded.add(role);
                  }
                  setExpandedRoles(newExpanded);
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <Users className="w-5 h-5 text-purple-400" />
                  <span className="text-white font-medium capitalize">{role}s</span>
                  {roleRule && (
                    <EnhancedBadge variant="success" size="sm">Can access all clients</EnhancedBadge>
                  )}
                </div>
                {isExpanded ? (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                )}
              </button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-gray-700 p-4 bg-gray-800/30"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-gray-400 text-sm">
                        Allow all {role}s to chat with all clients
                      </p>
                      <button
                        onClick={async () => {
                          setIsSubmitting(true);
                          if (roleRule) {
                            await deleteRule(roleRule.id);
                          } else {
                            await createRule({
                              ruleType: 'allow_by_role',
                              teamMemberRoles: [role],
                              name: `Allow ${role}s`,
                              isActive: true,
                              priority: 50,
                            });
                          }
                          setIsSubmitting(false);
                          setSuccessMessage(roleRule ? 'Rule removed' : 'Rule created');
                        }}
                        disabled={isSubmitting}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                          roleRule
                            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                            : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                        }`}
                      >
                        {roleRule ? 'Revoke Access' : 'Grant Access'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    );
  };

  // Render individual permissions tab (matrix view)
  const renderIndividualTab = () => (
    <div className="space-y-4">
      {/* Search and bulk actions */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search team members or clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
          />
        </div>

        {selectedMembers.length > 0 && selectedClients.length > 0 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleBulkGrant}
            disabled={isSubmitting}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-medium transition-colors"
          >
            <UserCheck className="w-4 h-4" />
            <span>Grant {selectedMembers.length * selectedClients.length} Permissions</span>
          </motion.button>
        )}
      </div>

      {/* Selection info */}
      {(selectedMembers.length > 0 || selectedClients.length > 0) && (
        <div className="flex items-center justify-between p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg mb-4">
          <span className="text-purple-300 text-sm">
            {selectedMembers.length} team member(s) and {selectedClients.length} client(s) selected
          </span>
          <button
            onClick={() => {
              setSelectedMembers([]);
              setSelectedClients([]);
            }}
            className="text-purple-400 hover:text-purple-300 text-sm"
          >
            Clear selection
          </button>
        </div>
      )}

      {/* Matrix grid */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="p-3 text-left">
                <span className="text-gray-400 text-sm">Team Member / Client</span>
              </th>
              {filteredClientContacts.slice(0, 10).map(client => (
                <th key={client.id} className="p-2 text-center">
                  <button
                    onClick={() => {
                      if (selectedClients.includes(client.id)) {
                        setSelectedClients(selectedClients.filter(id => id !== client.id));
                      } else {
                        setSelectedClients([...selectedClients, client.id]);
                      }
                    }}
                    className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                      selectedClients.includes(client.id)
                        ? 'bg-purple-500/20'
                        : 'hover:bg-gray-800'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-gray-400 mb-1" />
                    <span className="text-white text-xs font-medium truncate max-w-[80px]">
                      {client.name}
                    </span>
                    {client.company && (
                      <span className="text-gray-500 text-xs truncate max-w-[80px]">
                        {client.company}
                      </span>
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredTeamContacts.map(member => (
              <tr key={member.id} className="border-b border-gray-700/50 hover:bg-gray-800/30">
                <td className="p-3">
                  <button
                    onClick={() => {
                      if (selectedMembers.includes(member.id)) {
                        setSelectedMembers(selectedMembers.filter(id => id !== member.id));
                      } else {
                        setSelectedMembers([...selectedMembers, member.id]);
                      }
                    }}
                    className={`flex items-center space-x-3 p-2 rounded-lg transition-colors ${
                      selectedMembers.includes(member.id)
                        ? 'bg-purple-500/20'
                        : 'hover:bg-gray-800'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
                      <span className="text-white text-sm font-medium">
                        {member.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="text-left">
                      <p className="text-white text-sm font-medium">{member.name}</p>
                      <p className="text-gray-500 text-xs">{member.department || 'Team Member'}</p>
                    </div>
                  </button>
                </td>
                {filteredClientContacts.slice(0, 10).map(client => {
                  const hasAccess = hasPermission(member.id, client.id);
                  return (
                    <td key={client.id} className="p-2 text-center">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleTogglePermission(member.id, client.id)}
                        disabled={isSubmitting}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                          hasAccess
                            ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            : 'bg-gray-700 text-gray-500 hover:bg-gray-600'
                        }`}
                      >
                        {hasAccess ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <X className="w-4 h-4" />
                        )}
                      </motion.button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredClientContacts.length > 10 && (
        <p className="text-gray-400 text-sm text-center mt-4">
          Showing first 10 clients. Use search to find specific clients.
        </p>
      )}
    </div>
  );

  // Render pending clients tab
  const renderPendingTab = () => (
    <div className="space-y-4">
      {pendingClients.length === 0 ? (
        <div className="text-center py-12">
          <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">All Caught Up</h3>
          <p className="text-gray-400">No pending clients need permission configuration</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-white">Pending Clients</h3>
              <p className="text-gray-400 text-sm">
                New clients that need chat permissions configured
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleGrantAllPending}
              disabled={isSubmitting}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-medium transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              <span>Grant All to All Members</span>
            </motion.button>
          </div>

          <div className="grid gap-4">
            {pendingClients.map(client => (
              <div
                key={client.id}
                className="flex items-center justify-between p-4 bg-gray-800/50 border border-yellow-500/30 rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                    <Bell className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{client.name}</p>
                    <div className="flex items-center space-x-3 text-gray-400 text-sm">
                      <span className="flex items-center space-x-1">
                        <Mail className="w-3 h-3" />
                        <span>{client.email}</span>
                      </span>
                      {client.company && (
                        <span className="flex items-center space-x-1">
                          <Building2 className="w-3 h-3" />
                          <span>{client.company}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <EnhancedBadge variant="warning" size="sm">
                    <Clock className="w-3 h-3 mr-1" />
                    New
                  </EnhancedBadge>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={async () => {
                      // Grant to all team members
                      setIsSubmitting(true);
                      const memberIds = teamContacts.map(m => m.id);
                      await bulkGrantPermissions(memberIds, [client.id]);
                      setIsSubmitting(false);
                      setSuccessMessage('Permissions granted');
                    }}
                    disabled={isSubmitting}
                    className="px-3 py-1.5 bg-green-500/20 text-green-400 hover:bg-green-500/30 rounded-lg text-sm font-medium transition-colors"
                  >
                    Grant All
                  </motion.button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  // Render history tab (placeholder)
  const renderHistoryTab = () => (
    <div className="text-center py-12">
      <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-white mb-2">Permission History</h3>
      <p className="text-gray-400 text-sm">
        View recent permission changes and audit log
      </p>
      <p className="text-gray-500 text-sm mt-4">
        {permissions.length} total permissions on record
      </p>
    </div>
  );

  // Don't render for non-admin users
  if (!isAdmin) {
    return (
      <div className="text-center py-12">
        <Lock className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">Access Denied</h3>
        <p className="text-gray-400">You need admin privileges to manage chat permissions</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Chat Permissions</h2>
          <p className="text-gray-400 text-sm">Control who can chat with clients</p>
        </div>
        <div className="flex items-center space-x-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              fetchPermissions();
              fetchRules();
              fetchPendingClients();
              fetchStats();
            }}
            disabled={isLoading}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </motion.button>
        </div>
      </div>

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/30 rounded-lg"
          >
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-300">{error}</span>
            </div>
            <button onClick={clearError} className="text-red-400 hover:text-red-300">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success message */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center space-x-3 p-4 bg-green-500/10 border border-green-500/30 rounded-lg"
          >
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="text-green-300">{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex space-x-1 p-1 bg-gray-800/50 rounded-xl overflow-x-auto">
        {[
          { id: 'quick', label: 'Quick Rules', icon: Shield },
          { id: 'roles', label: 'By Role', icon: Users },
          { id: 'individual', label: 'Individual', icon: UserCheck },
          { id: 'pending', label: 'Pending', icon: Bell, count: pendingClients.length },
          { id: 'history', label: 'History', icon: History },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg font-medium transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/20'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className="bg-gradient-to-r from-amber-500 to-amber-600 text-white text-xs rounded-full px-2 py-0.5 font-semibold shadow-sm">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-900/50 border border-gray-700/50 p-6">
        {isLoading && !permissions.length ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          </div>
        ) : (
          <>
            {activeTab === 'quick' && renderQuickRulesTab()}
            {activeTab === 'roles' && renderRoleRulesTab()}
            {activeTab === 'individual' && renderIndividualTab()}
            {activeTab === 'pending' && renderPendingTab()}
            {activeTab === 'history' && renderHistoryTab()}
          </>
        )}
      </div>
    </div>
  );
};

export default ChatPermissionManager;
