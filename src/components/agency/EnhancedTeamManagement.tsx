import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, UserPlus, Settings, BarChart3, Clock, TrendingUp,
  Shield, CheckCircle, XCircle, AlertCircle, Plus, Edit,
  Trash2, Search, Filter, Download, RefreshCw, Eye,
  Activity, Zap, Target, Award, Calendar, MessageSquare,
  ChevronDown, MoreVertical, Mail, Briefcase, Layers
} from 'lucide-react';
import teamService, { Team, TeamMember, CreateTeamRequest } from '../../services/teamService';
import { useAuth } from '../../hooks/useAuth';
import { getAuthToken } from '../../utils/authStorage';
import { useTabState } from '../../hooks/useSectionState';

// Helper functions (defined once at module level)
const getRoleColor = (role: string) => {
  const colors: Record<string, string> = {
    owner: 'text-purple-400 bg-purple-500/10',
    admin: 'text-blue-400 bg-blue-500/10',
    manager: 'text-green-400 bg-green-500/10',
    member: 'text-gray-400 bg-gray-500/10',
    viewer: 'text-yellow-400 bg-yellow-500/10',
    guest: 'text-orange-400 bg-orange-500/10',
  };
  return colors[role] || 'text-gray-400 bg-gray-500/10';
};

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    active: 'text-green-400 bg-green-500/10',
    inactive: 'text-gray-400 bg-gray-500/10',
    archived: 'text-red-400 bg-red-500/10',
  };
  return colors[status] || 'text-gray-400 bg-gray-500/10';
};

const getAvailabilityColor = (status: string) => {
  const colors: Record<string, string> = {
    available: 'bg-green-400',
    busy: 'bg-yellow-400',
    unavailable: 'bg-red-400',
    vacation: 'bg-blue-400',
  };
  return colors[status] || 'bg-gray-400';
};

const getRoleIcon = (role: string) => {
  const icons: Record<string, React.ElementType> = {
    owner: Shield,
    admin: Shield,
    manager: Briefcase,
    member: Users,
    viewer: Eye,
    guest: Users,
  };
  return icons[role] || Users;
};

const getTeamTypeIcon = (type: string) => {
  const icons: Record<string, React.ElementType> = {
    content_team: Edit,
    marketing_team: TrendingUp,
    design_team: Layers,
    client_team: Users,
    review_team: CheckCircle,
    custom: Settings,
  };
  return icons[type] || Users;
};

// Avatar component with gradient initial fallback
const MemberAvatar: React.FC<{ name: string; size?: 'sm' | 'md' | 'lg' }> = ({ name, size = 'md' }) => {
  const initials = name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  };

  // Generate a consistent gradient based on the name
  const gradients = [
    'from-purple-500 to-blue-500',
    'from-blue-500 to-cyan-500',
    'from-green-500 to-emerald-500',
    'from-orange-500 to-red-500',
    'from-pink-500 to-purple-500',
    'from-indigo-500 to-purple-500',
  ];
  const gradientIndex = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % gradients.length;

  return (
    <div className={`${sizeClasses[size]} bg-gradient-to-br ${gradients[gradientIndex]} rounded-full flex items-center justify-center font-semibold text-white flex-shrink-0`}>
      {initials || '?'}
    </div>
  );
};

const EnhancedTeamManagement: React.FC = () => {
  const { userId } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  // Use persisted tab state - survives section switching (removed 'overview' tab)
  const [activeTab, setActiveTab] = useTabState<'members' | 'workload' | 'metrics' | 'settings'>('team-management', 'members');
  // Mobile team selector
  const [showMobileTeamSelector, setShowMobileTeamSelector] = useState(false);

  // Modals
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showEditTeam, setShowEditTeam] = useState(false);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    setLoading(true);
    setError(null);

    const result = await teamService.getMyTeams();

    if (result.success && result.teams) {
      setTeams(result.teams);
      if (result.teams.length > 0 && !selectedTeam) {
        setSelectedTeam(result.teams[0]);
      }
    } else {
      setError(result.error || 'Failed to load teams');
    }

    setLoading(false);
  };

  const handleCreateTeam = async (teamData: CreateTeamRequest) => {
    const result = await teamService.createTeam(teamData);

    if (result.success && result.team) {
      setTeams([...teams, result.team]);
      setSelectedTeam(result.team);
      setShowCreateTeam(false);
      return { success: true };
    } else {
      return { success: false, error: result.error || 'Failed to create team' };
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (!confirm('Are you sure you want to archive this team?')) return;

    const result = await teamService.deleteTeam(teamId);

    if (result.success) {
      await loadTeams();
      setSelectedTeam(null);
    } else {
      setError(result.error || 'Failed to delete team');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-purple-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading teams...</p>
        </div>
      </div>
    );
  }

  const filteredTeams = teams.filter(team =>
    team.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center space-x-3">
            <Users className="w-7 h-7 sm:w-8 sm:h-8 text-purple-400" />
            <span>Staff & Team Management</span>
          </h2>
          <p className="text-gray-400 mt-1 text-sm sm:text-base">Organize your staff into teams, assign roles, and manage workload</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowCreateTeam(true)}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl font-medium transition flex items-center space-x-2 shadow-lg"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Create Team</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </div>

      {/* Quick Guide */}
      {teams.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-3">Getting Started with Teams</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-purple-400 font-bold">1</span>
              </div>
              <div>
                <p className="text-white font-medium">Create a Team</p>
                <p className="text-gray-400">Organize staff by department (Content, Marketing, Design, etc.)</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-purple-400 font-bold">2</span>
              </div>
              <div>
                <p className="text-white font-medium">Invite Staff Members</p>
                <p className="text-gray-400">Send email invitations to your employees to join the team</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-purple-400 font-bold">3</span>
              </div>
              <div>
                <p className="text-white font-medium">Assign Roles & Clients</p>
                <p className="text-gray-400">Set permissions and assign clients to team members</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center justify-between"
        >
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <p className="text-red-400">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300">
            <XCircle className="w-5 h-5" />
          </button>
        </motion.div>
      )}

      {/* Stats Cards - Responsive 2x2 on mobile, 4 columns on desktop */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-xl p-4 sm:p-6"
        >
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 sm:w-6 sm:h-6 text-purple-400" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white">{teams.length}</h3>
          <p className="text-gray-400 text-xs sm:text-sm">Total Teams</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-xl p-4 sm:p-6"
        >
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <UserPlus className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white">
            {teams.reduce((sum, team) => sum + team.members.length, 0)}
          </h3>
          <p className="text-gray-400 text-xs sm:text-sm">Total Members</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-xl p-4 sm:p-6"
        >
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white">
            {teams.filter(t => t.status === 'active').length}
          </h3>
          <p className="text-gray-400 text-xs sm:text-sm">Active Teams</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-xl p-4 sm:p-6"
        >
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-orange-400" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white">
            {teams.reduce((sum, team) => sum + team.workload.current_assignments, 0)}
          </h3>
          <p className="text-gray-400 text-xs sm:text-sm">Active Assignments</p>
        </motion.div>
      </div>

      {/* Mobile Team Selector */}
      <div className="lg:hidden">
        <button
          onClick={() => setShowMobileTeamSelector(!showMobileTeamSelector)}
          className="w-full glass rounded-xl p-4 flex items-center justify-between"
        >
          <div className="flex items-center space-x-3">
            {selectedTeam ? (
              <>
                {(() => {
                  const TypeIcon = getTeamTypeIcon(selectedTeam.type);
                  return (
                    <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                      <TypeIcon className="w-5 h-5 text-purple-400" />
                    </div>
                  );
                })()}
                <div>
                  <h4 className="font-semibold text-white">{selectedTeam.name}</h4>
                  <p className="text-sm text-gray-400">{selectedTeam.members.length} members</p>
                </div>
              </>
            ) : (
              <span className="text-gray-400">Select a team</span>
            )}
          </div>
          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showMobileTeamSelector ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {showMobileTeamSelector && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2 glass rounded-xl p-2 space-y-1 max-h-64 overflow-y-auto">
                {filteredTeams.map((team) => {
                  const TypeIcon = getTeamTypeIcon(team.type);
                  return (
                    <button
                      key={team._id}
                      onClick={() => {
                        setSelectedTeam(team);
                        setShowMobileTeamSelector(false);
                      }}
                      className={`w-full p-3 rounded-lg flex items-center space-x-3 transition ${
                        selectedTeam?._id === team._id
                          ? 'bg-purple-500/20 border border-purple-500'
                          : 'hover:bg-gray-800/50'
                      }`}
                    >
                      <div className="w-8 h-8 bg-gray-700 rounded-lg flex items-center justify-center">
                        <TypeIcon className="w-4 h-4 text-gray-400" />
                      </div>
                      <div className="flex-1 text-left">
                        <h5 className="font-medium text-white text-sm">{team.name}</h5>
                        <p className="text-xs text-gray-400">{team.members.length} members</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-xs ${getStatusColor(team.status)}`}>
                        {team.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Content - Responsive layout: 1/4 + 3/4 on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Teams List - Hidden on mobile (using dropdown instead) */}
        <div className="hidden lg:block glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Teams</h3>
            <button onClick={loadTeams} className="text-gray-400 hover:text-white transition">
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search teams..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 transition"
            />
          </div>

          {/* Teams List */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto custom-scrollbar">
            {filteredTeams.map((team) => {
              const TypeIcon = getTeamTypeIcon(team.type);
              return (
                <motion.div
                  key={team._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileHover={{ scale: 1.02 }}
                  className={`p-4 rounded-lg cursor-pointer transition-all ${
                    selectedTeam?._id === team._id
                      ? 'bg-purple-500/20 border-2 border-purple-500 shadow-lg shadow-purple-500/10'
                      : 'bg-gray-800/50 hover:bg-gray-800 border-2 border-transparent hover:border-gray-700'
                  }`}
                  onClick={() => setSelectedTeam(team)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gray-700/50 rounded-lg flex items-center justify-center">
                        <TypeIcon className="w-4 h-4 text-gray-400" />
                      </div>
                      <h4 className="font-semibold text-white text-sm">{team.name}</h4>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs ${getStatusColor(team.status)}`}>
                      {team.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mb-3 line-clamp-2">{team.description || 'No description'}</p>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center space-x-1 bg-gray-700/50 px-2 py-1 rounded">
                      <Users className="w-3 h-3" />
                      <span>{team.members.length}</span>
                    </span>
                    <span className="capitalize text-gray-500">{team.type.replace('_', ' ')}</span>
                  </div>
                </motion.div>
              );
            })}

            {teams.length === 0 && (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-400 mb-2">No Teams Yet</h4>
                <p className="text-sm text-gray-500 mb-4">Create your first team to get started</p>
                <button
                  onClick={() => setShowCreateTeam(true)}
                  className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white text-sm transition"
                >
                  Create Team
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Team Details - Takes 3/4 width on desktop */}
        <div className="lg:col-span-3 glass rounded-xl p-4 sm:p-6">
          {selectedTeam ? (
            <>
              {/* Team Header with Overview Info */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-white">{selectedTeam.name}</h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(selectedTeam.status)}`}>
                      {selectedTeam.status}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm mb-4">{selectedTeam.description || 'No description'}</p>

                  {/* Quick Info (moved from Overview tab) */}
                  <div className="flex flex-wrap gap-3 text-sm">
                    <div className="flex items-center space-x-2 bg-gray-800/50 px-3 py-1.5 rounded-lg">
                      {(() => {
                        const TypeIcon = getTeamTypeIcon(selectedTeam.type);
                        return <TypeIcon className="w-4 h-4 text-gray-400" />;
                      })()}
                      <span className="text-gray-300 capitalize">{selectedTeam.type.replace('_', ' ')}</span>
                    </div>
                    <div className="flex items-center space-x-2 bg-gray-800/50 px-3 py-1.5 rounded-lg">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-300">{selectedTeam.members.length} members</span>
                    </div>
                    <div className="flex items-center space-x-2 bg-gray-800/50 px-3 py-1.5 rounded-lg">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-300">Created {new Date(selectedTeam.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowEditTeam(true)}
                    className="px-3 sm:px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white flex items-center space-x-2 transition"
                  >
                    <Edit className="w-4 h-4" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteTeam(selectedTeam._id)}
                    className="px-3 sm:px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 flex items-center space-x-2 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Archive</span>
                  </button>
                </div>
              </div>

              {/* Tabs - Removed Overview tab */}
              <div className="flex space-x-1 sm:space-x-2 mb-6 border-b border-gray-700 overflow-x-auto pb-px">
                {[
                  { id: 'members', label: 'Members', icon: Users },
                  { id: 'workload', label: 'Workload', icon: Activity },
                  { id: 'metrics', label: 'Metrics', icon: BarChart3 },
                  { id: 'settings', label: 'Settings', icon: Settings },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center space-x-2 px-3 sm:px-4 py-3 rounded-t-lg transition whitespace-nowrap ${
                        activeTab === tab.id
                          ? 'bg-purple-500/20 text-purple-400 border-b-2 border-purple-500 -mb-px'
                          : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-sm font-medium">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              <div className="space-y-6">
                {activeTab === 'members' && (
                  <TeamMembers
                    team={selectedTeam}
                    onAddMember={() => setShowAddMember(true)}
                    onRefresh={loadTeams}
                  />
                )}

                {activeTab === 'workload' && (
                  <TeamWorkload team={selectedTeam} />
                )}

                {activeTab === 'metrics' && (
                  <TeamMetrics team={selectedTeam} />
                )}

                {activeTab === 'settings' && (
                  <TeamSettings team={selectedTeam} onRefresh={loadTeams} />
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full min-h-[400px]">
              <div className="text-center">
                <Users className="w-20 h-20 text-gray-600 mx-auto mb-4" />
                <h4 className="text-xl font-medium text-gray-400 mb-2">No Team Selected</h4>
                <p className="text-gray-500">Select a team from the list to view details</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showCreateTeam && (
        <CreateTeamModal
          onClose={() => setShowCreateTeam(false)}
          onCreate={handleCreateTeam}
        />
      )}

      {showAddMember && selectedTeam && (
        <AddMemberModal
          team={selectedTeam}
          onClose={() => setShowAddMember(false)}
          onSuccess={loadTeams}
        />
      )}

      {showEditTeam && selectedTeam && (
        <EditTeamModal
          team={selectedTeam}
          onClose={() => setShowEditTeam(false)}
          onSuccess={loadTeams}
        />
      )}
    </div>
  );
};

// Sub-components

const TeamMembers: React.FC<{ team: Team; onAddMember: () => void; onRefresh: () => void }> = ({ team, onAddMember, onRefresh }) => {
  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;

    const result = await teamService.removeMember(team._id, memberId);
    if (result.success) {
      onRefresh();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-white">Team Members ({team.members.length})</h4>
        <button
          onClick={onAddMember}
          className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white flex items-center space-x-2 transition"
        >
          <UserPlus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Member</span>
        </button>
      </div>

      <div className="space-y-3">
        {team.members.map((member) => {
          const availability = team.workload.availability.find(a => a.user_id === member.user_id);
          const RoleIcon = getRoleIcon(member.role);
          // Use member name or fall back to formatted user_id
          const displayName = member.user_id.includes('@')
            ? member.user_id.split('@')[0].split('.').map(n => n.charAt(0).toUpperCase() + n.slice(1)).join(' ')
            : member.user_id;
          const email = member.user_id.includes('@') ? member.user_id : `${member.user_id}@team.local`;

          return (
            <motion.div
              key={member.user_id}
              className="bg-gray-800/30 hover:bg-gray-800/50 rounded-xl p-4 transition"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {/* Avatar with availability indicator */}
                  <div className="relative">
                    <MemberAvatar name={displayName} size="md" />
                    {availability && (
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 ${getAvailabilityColor(availability.status)} rounded-full border-2 border-gray-800`} />
                    )}
                  </div>

                  {/* Member Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <h5 className="font-medium text-white truncate">{displayName}</h5>
                      <span className={`px-2 py-0.5 rounded text-xs flex items-center space-x-1 ${getRoleColor(member.role)}`}>
                        <RoleIcon className="w-3 h-3" />
                        <span className="capitalize">{member.role}</span>
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-sm text-gray-400">
                      <span className="flex items-center space-x-1 truncate">
                        <Mail className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{email}</span>
                      </span>
                      <span className="hidden sm:flex items-center space-x-1 text-gray-500">
                        <Calendar className="w-3 h-3" />
                        <span>Joined {new Date(member.joined_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2">
                  {availability && (
                    <span className={`hidden sm:block text-xs px-2 py-1 rounded capitalize ${
                      availability.status === 'available' ? 'text-green-400 bg-green-500/10' :
                      availability.status === 'busy' ? 'text-yellow-400 bg-yellow-500/10' :
                      availability.status === 'vacation' ? 'text-blue-400 bg-blue-500/10' :
                      'text-red-400 bg-red-500/10'
                    }`}>
                      {availability.status}
                    </span>
                  )}
                  <button
                    onClick={() => handleRemoveMember(member.user_id)}
                    className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                    title="Remove member"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}

        {team.members.length === 0 && (
          <div className="text-center py-12 bg-gray-800/20 rounded-xl">
            <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 mb-4">No members in this team yet</p>
            <button
              onClick={onAddMember}
              className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white text-sm transition"
            >
              Add First Member
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const TeamWorkload: React.FC<{ team: Team }> = ({ team }) => {
  const { workload } = team;
  const capacityUsed = (workload.current_assignments / workload.capacity.max_concurrent_assignments) * 100;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gray-800/30 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-400">Current Assignments</p>
            <Activity className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-white">{workload.current_assignments}</p>
          <p className="text-xs text-gray-500 mt-1">
            of {workload.capacity.max_concurrent_assignments} max
          </p>
        </div>

        <div className="bg-gray-800/30 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-400">Pending Approvals</p>
            <Clock className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-2xl font-bold text-white">{workload.pending_approvals}</p>
        </div>

        <div className="bg-gray-800/30 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-400">Overdue Items</p>
            <AlertCircle className="w-5 h-5 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-white">{workload.overdue_items}</p>
        </div>
      </div>

      <div className="bg-gray-800/30 rounded-xl p-4">
        <h5 className="font-semibold text-white mb-4">Capacity Usage</h5>
        <div className="mb-2">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-gray-400">Current Load</span>
            <span className="text-white">{capacityUsed.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${
                capacityUsed > 90 ? 'bg-red-500' :
                capacityUsed > 70 ? 'bg-yellow-500' :
                'bg-green-500'
              }`}
              style={{ width: `${Math.min(capacityUsed, 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const TeamMetrics: React.FC<{ team: Team }> = ({ team }) => {
  const { metrics } = team;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          label="Content Created"
          value={metrics.total_content_created}
          icon={Plus}
          color="blue"
        />
        <MetricCard
          label="Content Approved"
          value={metrics.total_content_approved}
          icon={CheckCircle}
          color="green"
        />
        <MetricCard
          label="Content Rejected"
          value={metrics.total_content_rejected}
          icon={XCircle}
          color="red"
        />
        <MetricCard
          label="Content Published"
          value={metrics.total_content_published}
          icon={Target}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gray-800/30 rounded-xl p-4">
          <p className="text-sm text-gray-400 mb-2">Avg Approval Time</p>
          <p className="text-2xl font-bold text-white">{metrics.avg_approval_time_hours.toFixed(1)}h</p>
        </div>
        <div className="bg-gray-800/30 rounded-xl p-4">
          <p className="text-sm text-gray-400 mb-2">Quality Score</p>
          <p className="text-2xl font-bold text-white">{metrics.avg_content_quality_score.toFixed(1)}/10</p>
        </div>
        <div className="bg-gray-800/30 rounded-xl p-4">
          <p className="text-sm text-gray-400 mb-2">Productivity</p>
          <p className="text-2xl font-bold text-white">{metrics.productivity_score.toFixed(1)}%</p>
        </div>
      </div>
    </div>
  );
};

const MetricCard: React.FC<{
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
}> = ({ label, value, icon: Icon, color }) => {
  const colorClasses: Record<string, string> = {
    blue: 'text-blue-400 bg-blue-500/20',
    green: 'text-green-400 bg-green-500/20',
    red: 'text-red-400 bg-red-500/20',
    purple: 'text-purple-400 bg-purple-500/20',
  };

  return (
    <div className="bg-gray-800/30 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs sm:text-sm text-gray-400">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorClasses[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-xl sm:text-2xl font-bold text-white">{value}</p>
    </div>
  );
};

const TeamSettings: React.FC<{ team: Team; onRefresh: () => void }> = ({ team, onRefresh }) => {
  return (
    <div className="space-y-6">
      <div className="bg-gray-800/30 rounded-xl p-4">
        <h5 className="font-semibold text-white mb-4">Team Settings</h5>
        <div className="space-y-3">
          <div>
            <p className="text-sm text-gray-400">Assignment Strategy</p>
            <p className="text-white capitalize">{team.settings.assignment_strategy.replace('_', ' ')}</p>
          </div>
          <div>
            <p className="text-sm text-gray-400">Auto Assign Content</p>
            <p className="text-white">{team.settings.auto_assign_content ? 'Enabled' : 'Disabled'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-400">Min Approvals Required</p>
            <p className="text-white">{team.settings.approval_requirements.min_approvals}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Modal Components
const CreateTeamModal: React.FC<{
  onClose: () => void;
  onCreate: (data: CreateTeamRequest) => Promise<{ success: boolean; error?: string }>;
}> = ({ onClose, onCreate }) => {
  const [formData, setFormData] = useState<CreateTeamRequest>({
    name: '',
    description: '',
    type: 'content_team',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await onCreate(formData);

    if (!result.success) {
      setError(result.error || 'Failed to create team');
    }

    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gray-900 rounded-xl p-6 max-w-md w-full border border-gray-700"
      >
        <h3 className="text-xl font-bold text-white mb-4">Create New Team</h3>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Team Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
              placeholder="Enter team name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
              placeholder="Enter team description"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Team Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
            >
              <option value="content_team">Content Team</option>
              <option value="marketing_team">Marketing Team</option>
              <option value="design_team">Design Team</option>
              <option value="client_team">Client Team</option>
              <option value="review_team">Review Team</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div className="flex items-center space-x-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white font-medium transition disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                'Create Team'
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-white font-medium transition disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const AddMemberModal: React.FC<{
  team: Team;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ team, onClose, onSuccess }) => {
  const [mode, setMode] = useState<'invite' | 'existing'>('invite');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<TeamMember['role']>('member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === 'invite') {
        // Send invitation via API
        const token = getAuthToken();
        const response = await fetch('/api/teams/invite', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
          },
          body: JSON.stringify({
            teamId: team._id,
            email,
            name,
            role,
          }),
        });

        const data = await response.json();
        if (data.success) {
          onSuccess();
          onClose();
        } else {
          setError(data.error || 'Failed to send invitation');
        }
      } else {
        // Add existing user by ID
        const result = await teamService.addMember(team._id, { user_id: userId, role });
        if (result.success) {
          onSuccess();
          onClose();
        } else {
          setError(result.error || 'Failed to add member');
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const roleDescriptions: Record<string, string> = {
    admin: 'Full team management, can add/remove members',
    manager: 'Can assign tasks and approve content',
    member: 'Can create and edit content',
    viewer: 'Read-only access to team content',
    guest: 'Limited temporary access',
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gray-900 rounded-xl p-6 max-w-md w-full border border-gray-700"
      >
        <h3 className="text-xl font-bold text-white mb-2">Add Team Member</h3>
        <p className="text-gray-400 text-sm mb-6">Invite a new staff member or add an existing user to this team.</p>

        {/* Mode Toggle */}
        <div className="flex space-x-2 mb-6">
          <button
            type="button"
            onClick={() => setMode('invite')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition ${
              mode === 'invite'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-4 h-4 inline mr-2" />
            Invite New Staff
          </button>
          <button
            type="button"
            onClick={() => setMode('existing')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition ${
              mode === 'existing'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            Add Existing User
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'invite' ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
                  placeholder="colleague@company.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
                  placeholder="John Doe"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                User Email or ID *
              </label>
              <input
                type="text"
                required
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
                placeholder="user@company.com or user ID"
              />
              <p className="text-xs text-gray-500 mt-1">
                Enter the email or ID of a user who already has an account.
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Role *
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
            >
              <option value="member">Member</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
              <option value="viewer">Viewer</option>
              <option value="guest">Guest</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              {roleDescriptions[role]}
            </p>
          </div>

          <div className="flex items-center space-x-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white font-medium transition disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : mode === 'invite' ? (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Send Invitation
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Member
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-white font-medium transition disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>

        {mode === 'invite' && (
          <p className="text-xs text-gray-500 mt-4 text-center">
            An email invitation will be sent with instructions to join your team.
          </p>
        )}
      </motion.div>
    </div>
  );
};

const EditTeamModal: React.FC<{
  team: Team;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ team, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: team.name,
    description: team.description || '',
    type: team.type,
    status: team.status,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await teamService.updateTeam(team._id, formData);

    if (result.success) {
      onSuccess();
      onClose();
    } else {
      setError(result.error || 'Failed to update team');
    }

    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gray-900 rounded-xl p-6 max-w-md w-full border border-gray-700"
      >
        <h3 className="text-xl font-bold text-white mb-4">Edit Team</h3>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Team Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center space-x-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white font-medium transition disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                'Save Changes'
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-white font-medium transition disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default EnhancedTeamManagement;
