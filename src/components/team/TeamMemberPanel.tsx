/**
 * Team Member Panel - Manage team members with role-based controls
 */

import React, { useState } from 'react';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { Team, TeamMember } from '../../services/teamService';

interface TeamMemberPanelProps {
  team: Team | null;
  onEditPermissions: (member: TeamMember) => void;
  onInviteMember: () => void;
}

const TeamMemberPanel: React.FC<TeamMemberPanelProps> = ({
  team,
  onEditPermissions,
  onInviteMember,
}) => {
  const { updateMemberRole, removeTeamMember, setMemberAvailability, loading } = useTeamManagementStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterAvailability, setFilterAvailability] = useState<string>('all');
  const [expandedMember, setExpandedMember] = useState<string | null>(null);

  if (!team) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-800/50 flex items-center justify-center">
          <i className="fas fa-users text-4xl text-gray-500"></i>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Select a Team</h3>
        <p className="text-gray-400 max-w-md mx-auto">
          Choose a team from the Teams tab to view and manage its members.
        </p>
      </div>
    );
  }

  const getRoleColor = (role: TeamMember['role']) => {
    switch (role) {
      case 'owner': return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
      case 'admin': return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'manager': return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'member': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      case 'viewer': return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
      case 'guest': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
  };

  const getAvailabilityColor = (status?: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'busy': return 'bg-yellow-500';
      case 'unavailable': return 'bg-red-500';
      case 'vacation': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getAvailabilityLabel = (status?: string) => {
    switch (status) {
      case 'available': return 'Available';
      case 'busy': return 'Busy';
      case 'unavailable': return 'Unavailable';
      case 'vacation': return 'On Vacation';
      default: return 'Unknown';
    }
  };

  const getMemberAvailability = (memberId: string) => {
    return team.workload?.availability?.find(a => a.userId === memberId);
  };

  const filteredMembers = team.members.filter(member => {
    const availability = getMemberAvailability(member.userId);
    const matchesSearch = member.userId.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = filterRole === 'all' || member.role === filterRole;
    const matchesAvailability = filterAvailability === 'all' || availability?.status === filterAvailability;
    return matchesSearch && matchesRole && matchesAvailability;
  });

  const handleRoleChange = async (memberId: string, newRole: TeamMember['role']) => {
    const teamId = team._id || team.id;
    if (!teamId) return;
    await updateMemberRole(teamId, memberId, newRole);
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    const teamId = team._id || team.id;
    if (!teamId) return;
    if (window.confirm(`Are you sure you want to remove "${memberName}" from the team?`)) {
      await removeTeamMember(teamId, memberId);
    }
  };

  const handleAvailabilityChange = async (memberId: string, status: string) => {
    const teamId = team._id || team.id;
    if (!teamId) return;
    await setMemberAvailability(teamId, memberId, { status: status as any });
  };

  const getPermissionCount = (permissions: TeamMember['permissions']) => {
    return Object.values(permissions).filter(Boolean).length;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Team Members ({team.members.length})
          </h3>
          <p className="text-gray-400 text-sm">Manage roles, permissions, and availability</p>
        </div>
        <button
          onClick={onInviteMember}
          className="bg-violet-600 hover:bg-violet-700 px-4 py-2.5 rounded-lg font-medium transition flex items-center gap-2 w-fit"
        >
          <i className="fas fa-user-plus"></i>
          Add Member
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
          <input
            type="text"
            placeholder="Search members..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-800/50 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="all">All Roles</option>
          <option value="owner">Owner</option>
          <option value="admin">Admin</option>
          <option value="manager">Manager</option>
          <option value="member">Member</option>
          <option value="viewer">Viewer</option>
          <option value="guest">Guest</option>
        </select>
        <select
          value={filterAvailability}
          onChange={(e) => setFilterAvailability(e.target.value)}
          className="bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="all">All Status</option>
          <option value="available">Available</option>
          <option value="busy">Busy</option>
          <option value="unavailable">Unavailable</option>
          <option value="vacation">On Vacation</option>
        </select>
      </div>

      {/* Members List */}
      <div className="space-y-3">
        {filteredMembers.length > 0 ? (
          filteredMembers.map((member) => {
            const availability = getMemberAvailability(member.userId);
            const isExpanded = expandedMember === member.userId;

            return (
              <div
                key={member.userId}
                className="glass rounded-xl overflow-hidden"
              >
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-medium">
                        {member.role.charAt(0).toUpperCase()}
                      </div>
                      <div
                        className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-gray-900 ${getAvailabilityColor(availability?.status)}`}
                        title={getAvailabilityLabel(availability?.status)}
                      ></div>
                    </div>
                    <div>
                      <p className="font-medium text-white">{member.userId}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded-full text-xs border ${getRoleColor(member.role)}`}>
                          {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                        </span>
                        <span className="text-gray-400 text-xs">
                          {getPermissionCount(member.permissions)}/10 permissions
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setExpandedMember(isExpanded ? null : member.userId)}
                      className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition"
                    >
                      <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'}`}></i>
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-gray-700 p-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Role Selection */}
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Role</label>
                        <select
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.userId, e.target.value as TeamMember['role'])}
                          disabled={member.role === 'owner' || loading}
                          className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white disabled:opacity-50"
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="member">Member</option>
                          <option value="viewer">Viewer</option>
                          <option value="guest">Guest</option>
                        </select>
                      </div>

                      {/* Availability Selection */}
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Availability</label>
                        <select
                          value={availability?.status || 'available'}
                          onChange={(e) => handleAvailabilityChange(member.userId, e.target.value)}
                          disabled={loading}
                          className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white disabled:opacity-50"
                        >
                          <option value="available">Available</option>
                          <option value="busy">Busy</option>
                          <option value="unavailable">Unavailable</option>
                          <option value="vacation">On Vacation</option>
                        </select>
                      </div>

                      {/* Joined Date */}
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Joined</label>
                        <p className="text-white py-2">
                          {new Date(member.joinedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Permissions Grid */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <label className="text-sm text-gray-400">Permissions</label>
                        <button
                          onClick={() => onEditPermissions(member)}
                          className="text-violet-400 hover:text-violet-300 text-sm flex items-center gap-1"
                        >
                          <i className="fas fa-edit"></i>
                          Edit Permissions
                        </button>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                        {Object.entries(member.permissions).map(([key, value]) => (
                          <div
                            key={key}
                            className={`px-3 py-2 rounded-lg text-xs text-center ${
                              value
                                ? 'bg-green-500/10 text-green-400 border border-green-500/30'
                                : 'bg-gray-800 text-gray-500 border border-gray-700'
                            }`}
                          >
                            {key.replace(/^can/, '').replace(/([A-Z])/g, ' $1').trim()}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-700">
                      <button
                        onClick={() => onEditPermissions(member)}
                        className="px-4 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg transition flex items-center gap-2"
                      >
                        <i className="fas fa-shield-alt"></i>
                        Manage Permissions
                      </button>
                      {member.role !== 'owner' && (
                        <button
                          onClick={() => handleRemoveMember(member.userId, member.userId)}
                          className="px-4 py-2 text-sm bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition flex items-center gap-2"
                        >
                          <i className="fas fa-user-minus"></i>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-800/50 flex items-center justify-center">
              <i className="fas fa-user-slash text-2xl text-gray-500"></i>
            </div>
            <h4 className="text-lg font-medium text-white mb-1">No Members Found</h4>
            <p className="text-gray-400 text-sm">
              {searchQuery || filterRole !== 'all' || filterAvailability !== 'all'
                ? 'No members match your filters.'
                : 'This team has no members yet.'}
            </p>
          </div>
        )}
      </div>

      {/* Role Legend */}
      <div className="glass rounded-xl p-4">
        <h4 className="text-sm font-medium text-gray-400 mb-3">Role Hierarchy</h4>
        <div className="flex flex-wrap gap-3">
          {[
            { role: 'owner', desc: 'Full control, cannot be removed' },
            { role: 'admin', desc: 'Manage team settings and members' },
            { role: 'manager', desc: 'Assign work and approve content' },
            { role: 'member', desc: 'Create and edit content' },
            { role: 'viewer', desc: 'View-only access' },
            { role: 'guest', desc: 'Limited temporary access' },
          ].map((item) => (
            <div key={item.role} className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-xs border ${getRoleColor(item.role as TeamMember['role'])}`}>
                {item.role.charAt(0).toUpperCase() + item.role.slice(1)}
              </span>
              <span className="text-gray-400 text-xs">{item.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TeamMemberPanel;
