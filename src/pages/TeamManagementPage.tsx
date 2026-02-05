/**
 * Team Management Page - Comprehensive team management with role-based access control
 */

import React, { useState, useEffect } from 'react';
import { useTeamManagementStore } from '../stores/teamManagementStore';
import { Team, TeamMember } from '../services/teamService';
import CreateTeamModal from '../components/team/CreateTeamModal';
import TeamMemberPanel from '../components/team/TeamMemberPanel';
import TeamSettingsPanel from '../components/team/TeamSettingsPanel';
import TeamAnalyticsPanel from '../components/team/TeamAnalyticsPanel';
import TeamActivityPanel from '../components/team/TeamActivityPanel';
import InviteMemberModal from '../components/team/InviteMemberModal';
import MemberPermissionsModal from '../components/team/MemberPermissionsModal';
import PendingInvitationsPanel from '../components/team/PendingInvitationsPanel';
import UserManagementPanel from '../components/team/UserManagementPanel';
import { useCommunicationBridge } from '../hooks/useCommunicationBridge';
import { useAppStore } from '../stores/appStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { getAuthToken } from '../utils/authStorage';

type TabType = 'teams' | 'members' | 'invitations' | 'settings' | 'analytics' | 'activity' | 'users';

const TeamManagementPage: React.FC = () => {
  const {
    teams,
    selectedTeam,
    loading,
    error,
    totalTeams,
    totalMembers,
    activeTeams,
    loadTeams,
    selectTeam,
    deleteTeam,
    clearError,
  } = useTeamManagementStore();

  const [activeTab, setActiveTab] = useState<TabType>('teams');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [pendingInvitationsCount, setPendingInvitationsCount] = useState(0);

  // Communication Hub integration
  const { createConversationFor, getConversationForEntity, currentUser } = useCommunicationBridge();
  const setActiveSection = useAppStore(state => state.setActiveSection);

  // Get current user role for showing admin tabs
  const authUser = useCustomAuthStore(state => state.user);
  const isAdminOrManager = authUser?.role === 'admin' || authUser?.role === 'manager';

  // Handle opening team chat in Communication Hub
  const handleOpenTeamChat = async (team: Team, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    try {
      // Check if a team channel already exists
      const existingConv = getConversationForEntity('team', team._id);
      if (existingConv) {
        setActiveSection('communication');
        return;
      }

      // Build participant list from team members
      const participants = team.members.map(member => ({
        id: member.user_id,
        name: member.user_id.split('.').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' '),
        email: `${member.user_id}@agency.com`,
      }));

      // Add current user if not already included
      if (currentUser && !participants.some(p => p.id === currentUser.id)) {
        participants.push({
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email || `${currentUser.id}@agency.com`,
        });
      }

      // Create team channel
      await createConversationFor({
        entity: {
          type: 'team',
          id: team._id,
          name: team.name,
        },
        participants,
        initialMessage: `Team channel created for: ${team.name}\n\nTeam type: ${team.type.replace('_', ' ')}\nMembers: ${team.members.length}`,
      });

      setActiveSection('communication');
    } catch (error) {
      console.error('Failed to open team chat:', error);
    }
  };

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  // Fetch pending invitations count when team changes
  useEffect(() => {
    const fetchPendingCount = async () => {
      if (!selectedTeam) {
        setPendingInvitationsCount(0);
        return;
      }
      try {
        const token = getAuthToken();
        // Use relative URL for nginx proxy in production
        const apiBase = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');
        const response = await fetch(
          `${apiBase}/api/teams/${selectedTeam._id}/pending-invitations`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await response.json();
        if (data.success) {
          setPendingInvitationsCount(data.invitations.length);
        }
      } catch (err) {
        console.error('Failed to fetch pending invitations count:', err);
      }
    };
    fetchPendingCount();
  }, [selectedTeam]);

  const filteredTeams = teams.filter(team => {
    const matchesSearch = team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (team.description?.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = filterType === 'all' || team.type === filterType;
    const matchesStatus = filterStatus === 'all' || team.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const getTeamTypeIcon = (type: Team['type']) => {
    switch (type) {
      case 'content_team': return 'fa-pen-fancy';
      case 'marketing_team': return 'fa-bullhorn';
      case 'design_team': return 'fa-palette';
      case 'client_team': return 'fa-handshake';
      case 'review_team': return 'fa-check-double';
      default: return 'fa-users';
    }
  };

  const getTeamTypeColor = (type: Team['type']) => {
    switch (type) {
      case 'content_team': return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'marketing_team': return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
      case 'design_team': return 'text-pink-400 bg-pink-500/10 border-pink-500/30';
      case 'client_team': return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'review_team': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
  };

  const getStatusColor = (status: Team['status']) => {
    switch (status) {
      case 'active': return 'text-green-400 bg-green-500/10';
      case 'inactive': return 'text-yellow-400 bg-yellow-500/10';
      case 'archived': return 'text-gray-400 bg-gray-500/10';
      default: return 'text-gray-400 bg-gray-500/10';
    }
  };

  const handleEditMemberPermissions = (member: TeamMember) => {
    setSelectedMember(member);
    setShowPermissionsModal(true);
  };

  const handleDeleteTeam = async (teamId: string, teamName: string) => {
    if (window.confirm(`Are you sure you want to archive the team "${teamName}"? This action can be reversed.`)) {
      await deleteTeam(teamId, false);
    }
  };

  const renderTeamsTab = () => (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
          <input
            type="text"
            placeholder="Search teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-800/50 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="all">All Types</option>
          <option value="content_team">Content Team</option>
          <option value="marketing_team">Marketing Team</option>
          <option value="design_team">Design Team</option>
          <option value="client_team">Client Team</option>
          <option value="review_team">Review Team</option>
          <option value="custom">Custom</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Teams Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-violet-500"></div>
        </div>
      ) : filteredTeams.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeams.map((team) => (
            <div
              key={team._id}
              className={`glass rounded-xl p-6 cursor-pointer transition-all hover:border-violet-500/50 ${
                selectedTeam?._id === team._id ? 'border-violet-500 ring-2 ring-violet-500/30' : ''
              }`}
              onClick={() => selectTeam(team)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-lg border ${getTeamTypeColor(team.type)}`}>
                  <i className={`fas ${getTeamTypeIcon(team.type)} text-xl`}></i>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(team.status)}`}>
                    {team.status}
                  </span>
                  <div className="relative group">
                    <button className="text-gray-400 hover:text-white p-1">
                      <i className="fas fa-ellipsis-v"></i>
                    </button>
                    <div className="absolute right-0 top-6 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-1 min-w-[140px] hidden group-hover:block z-10">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          selectTeam(team);
                          setActiveTab('settings');
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2"
                      >
                        <i className="fas fa-cog"></i> Settings
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          selectTeam(team);
                          setActiveTab('analytics');
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2"
                      >
                        <i className="fas fa-chart-bar"></i> Analytics
                      </button>
                      <button
                        onClick={(e) => handleOpenTeamChat(team, e)}
                        className="w-full px-4 py-2 text-left text-sm text-cyan-400 hover:bg-gray-700 flex items-center gap-2"
                      >
                        <i className="fas fa-comments"></i> Team Chat
                      </button>
                      <hr className="border-gray-700 my-1" />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTeam(team._id, team.name);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-gray-700 flex items-center gap-2"
                      >
                        <i className="fas fa-archive"></i> Archive
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <h3 className="text-lg font-semibold text-white mb-1">{team.name}</h3>
              <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                {team.description || 'No description provided'}
              </p>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-4">
                  <span className="text-gray-400">
                    <i className="fas fa-users mr-1.5"></i>
                    {team.members.length} members
                  </span>
                  <span className="text-gray-400">
                    <i className="fas fa-tasks mr-1.5"></i>
                    {team.workload?.current_assignments || 0} tasks
                  </span>
                </div>
              </div>

              {/* Workload indicator */}
              <div className="mt-4 pt-4 border-t border-gray-700/50">
                <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                  <span>Workload Capacity</span>
                  <span>
                    {team.workload?.current_assignments || 0}/{team.workload?.capacity?.max_concurrent_assignments || 10}
                  </span>
                </div>
                <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      ((team.workload?.current_assignments || 0) / (team.workload?.capacity?.max_concurrent_assignments || 10)) > 0.8
                        ? 'bg-red-500'
                        : ((team.workload?.current_assignments || 0) / (team.workload?.capacity?.max_concurrent_assignments || 10)) > 0.5
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{
                      width: `${Math.min(100, ((team.workload?.current_assignments || 0) / (team.workload?.capacity?.max_concurrent_assignments || 10)) * 100)}%`
                    }}
                  ></div>
                </div>
              </div>

              {/* Member avatars */}
              <div className="mt-4 flex items-center">
                <div className="flex -space-x-2">
                  {team.members.slice(0, 5).map((member, idx) => (
                    <div
                      key={idx}
                      className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 border-2 border-gray-900 flex items-center justify-center text-xs font-medium text-white"
                      title={member.user_id}
                    >
                      {member.role.charAt(0).toUpperCase()}
                    </div>
                  ))}
                  {team.members.length > 5 && (
                    <div className="w-8 h-8 rounded-full bg-gray-700 border-2 border-gray-900 flex items-center justify-center text-xs font-medium text-gray-300">
                      +{team.members.length - 5}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-800/50 flex items-center justify-center">
            <i className="fas fa-users text-4xl text-gray-500"></i>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No Teams Found</h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            {searchQuery || filterType !== 'all' || filterStatus !== 'all'
              ? 'No teams match your search criteria. Try adjusting your filters.'
              : 'Get started by creating your first team to organize your workflow.'}
          </p>
          {!searchQuery && filterType === 'all' && filterStatus === 'all' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-violet-600 hover:bg-violet-700 px-6 py-2.5 rounded-lg font-medium transition"
            >
              <i className="fas fa-plus mr-2"></i>
              Create Your First Team
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Team Management</h1>
          <p className="text-gray-400 mt-1">Manage your teams, members, and permissions</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (selectedTeam) {
                setShowInviteModal(true);
              } else if (teams.length > 0) {
                // Auto-select first team if none selected
                selectTeam(teams[0]);
                setShowInviteModal(true);
              } else {
                // Show create team modal if no teams exist
                setShowCreateModal(true);
              }
            }}
            className={`px-4 py-2.5 rounded-lg font-medium transition flex items-center gap-2 ${
              selectedTeam
                ? 'bg-gray-700 hover:bg-gray-600'
                : 'bg-gray-700/50 hover:bg-gray-600/50 text-gray-400'
            }`}
            title={!selectedTeam ? 'Select a team first to invite members' : 'Invite a new team member'}
          >
            <i className="fas fa-user-plus"></i>
            <span>Invite Member</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-violet-600 hover:bg-violet-700 px-4 py-2.5 rounded-lg font-medium transition flex items-center gap-2"
          >
            <i className="fas fa-plus"></i>
            <span>Create Team</span>
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <i className="fas fa-exclamation-circle text-red-400"></i>
            <p className="text-red-400">{error}</p>
          </div>
          <button onClick={clearError} className="text-red-400 hover:text-red-300">
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Teams</p>
              <p className="text-2xl font-bold text-white mt-1">{totalTeams}</p>
            </div>
            <div className="p-3 bg-violet-500/10 rounded-lg">
              <i className="fas fa-layer-group text-violet-400 text-xl"></i>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Active Teams</p>
              <p className="text-2xl font-bold text-white mt-1">{activeTeams}</p>
            </div>
            <div className="p-3 bg-green-500/10 rounded-lg">
              <i className="fas fa-check-circle text-green-400 text-xl"></i>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Members</p>
              <p className="text-2xl font-bold text-white mt-1">{totalMembers}</p>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <i className="fas fa-users text-blue-400 text-xl"></i>
            </div>
          </div>
        </div>
        <div
          className="glass rounded-xl p-5 cursor-pointer hover:border-violet-500/50 transition-all"
          onClick={() => {
            if (selectedTeam) setActiveTab('invitations');
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Pending Invites</p>
              <p className="text-2xl font-bold text-white mt-1">{pendingInvitationsCount}</p>
            </div>
            <div className="p-3 bg-yellow-500/10 rounded-lg">
              <i className="fas fa-envelope text-yellow-400 text-xl"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 bg-gray-800/50 rounded-lg p-1 w-fit flex-wrap">
        {[
          { id: 'teams', label: 'Teams', icon: 'fa-layer-group' },
          { id: 'members', label: 'Members', icon: 'fa-users' },
          { id: 'invitations', label: 'Invitations', icon: 'fa-envelope', badge: pendingInvitationsCount },
          { id: 'settings', label: 'Settings', icon: 'fa-cog' },
          { id: 'analytics', label: 'Analytics', icon: 'fa-chart-line' },
          { id: 'activity', label: 'Activity', icon: 'fa-history' },
          // Admin-only tab for user management
          ...(isAdminOrManager ? [{ id: 'users', label: 'User Management', icon: 'fa-user-cog' }] : []),
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`px-4 py-2 rounded-md font-medium text-sm transition flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-violet-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <i className={`fas ${tab.icon}`}></i>
            {tab.label}
            {'badge' in tab && tab.badge > 0 && (
              <span className="bg-yellow-500 text-gray-900 text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Selected Team Info */}
      {selectedTeam && activeTab !== 'teams' && activeTab !== 'users' && (
        <div className="glass rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-lg border ${getTeamTypeColor(selectedTeam.type)}`}>
              <i className={`fas ${getTeamTypeIcon(selectedTeam.type)} text-xl`}></i>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">{selectedTeam.name}</h3>
              <p className="text-gray-400 text-sm">{selectedTeam.members.length} members</p>
            </div>
          </div>
          <button
            onClick={() => {
              selectTeam(null);
              setActiveTab('teams');
            }}
            className="text-gray-400 hover:text-white transition"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'teams' && renderTeamsTab()}
        {activeTab === 'members' && (
          <TeamMemberPanel
            team={selectedTeam}
            onEditPermissions={handleEditMemberPermissions}
            onInviteMember={() => setShowInviteModal(true)}
          />
        )}
        {activeTab === 'invitations' && (
          <PendingInvitationsPanel
            team={selectedTeam}
            onInviteMember={() => setShowInviteModal(true)}
          />
        )}
        {activeTab === 'settings' && <TeamSettingsPanel team={selectedTeam} />}
        {activeTab === 'analytics' && <TeamAnalyticsPanel team={selectedTeam} />}
        {activeTab === 'activity' && <TeamActivityPanel team={selectedTeam} />}
        {activeTab === 'users' && isAdminOrManager && <UserManagementPanel />}
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CreateTeamModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            loadTeams();
          }}
        />
      )}

      {showInviteModal && selectedTeam && (
        <InviteMemberModal
          team={selectedTeam}
          onClose={() => setShowInviteModal(false)}
          onSuccess={() => {
            setShowInviteModal(false);
            loadTeams();
          }}
        />
      )}

      {showPermissionsModal && selectedTeam && selectedMember && (
        <MemberPermissionsModal
          team={selectedTeam}
          member={selectedMember}
          onClose={() => {
            setShowPermissionsModal(false);
            setSelectedMember(null);
          }}
          onSuccess={() => {
            setShowPermissionsModal(false);
            setSelectedMember(null);
            loadTeams();
          }}
        />
      )}
    </div>
  );
};

export default TeamManagementPage;
