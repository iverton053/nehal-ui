import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  Filter,
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  Shield,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  UserX,
  UserCog,
  Mail,
  Download,
  RefreshCw,
  ChevronDown,
  X,
  Check,
  AlertTriangle,
  Eye,
  Key,
  Clock,
  Building,
  Phone,
  Loader2,
} from 'lucide-react';
import { userManagementService, User, UserStats, UserFilters } from '../../services/userManagementService';

// Role badge component
const RoleBadge: React.FC<{ role: string }> = ({ role }) => {
  const roleConfig: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    admin: { bg: 'bg-red-500/20', text: 'text-red-400', icon: <ShieldAlert className="w-3 h-3" /> },
    manager: { bg: 'bg-blue-500/20', text: 'text-blue-400', icon: <ShieldCheck className="w-3 h-3" /> },
    user: { bg: 'bg-gray-500/20', text: 'text-gray-400', icon: <Shield className="w-3 h-3" /> },
  };

  const config = roleConfig[role] || roleConfig.user;

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.icon}
      {role.charAt(0).toUpperCase() + role.slice(1)}
    </span>
  );
};

// Status badge component
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const statusConfig: Record<string, { bg: string; text: string; dot: string }> = {
    active: { bg: 'bg-green-500/20', text: 'text-green-400', dot: 'bg-green-400' },
    inactive: { bg: 'bg-gray-500/20', text: 'text-gray-400', dot: 'bg-gray-400' },
    suspended: { bg: 'bg-red-500/20', text: 'text-red-400', dot: 'bg-red-400' },
  };

  const config = statusConfig[status] || statusConfig.inactive;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

// User card component
const UserCard: React.FC<{
  user: User;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onChangeRole: (user: User) => void;
  onChangeStatus: (user: User) => void;
  onResetPassword: (user: User) => void;
  onViewActivity: (user: User) => void;
  selected: boolean;
  onSelect: (id: string, selected: boolean) => void;
}> = ({ user, onEdit, onDelete, onChangeRole, onChangeStatus, onResetPassword, onViewActivity, selected, onSelect }) => {
  const [showMenu, setShowMenu] = useState(false);

  const displayName = user.profile?.displayName ||
    (user.profile?.firstName && user.profile?.lastName
      ? `${user.profile.firstName} ${user.profile.lastName}`
      : user.username);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-effect rounded-lg border p-4 transition-all ${
        selected ? 'border-purple-500/50 bg-purple-500/5' : 'border-white/10 hover:border-white/20'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <label className="flex items-center cursor-pointer mt-1">
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => onSelect(user._id, e.target.checked)}
            className="w-4 h-4 rounded border-white/20 bg-white/5 text-purple-500 focus:ring-purple-500/50"
          />
        </label>

        {/* Avatar */}
        <div className="flex-shrink-0">
          {user.profile?.avatar ? (
            <img
              src={user.profile.avatar}
              alt={displayName}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-medium">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        {/* User Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-medium text-white truncate">{displayName}</h4>
            <RoleBadge role={user.role} />
            <StatusBadge status={user.status} />
          </div>
          <p className="text-sm text-gray-400 truncate">{user.email}</p>
          <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {user.teamsCount || 0} teams
            </span>
            {user.profile?.company && (
              <span className="flex items-center gap-1">
                <Building className="w-3 h-3" />
                {user.profile.company}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(user.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* Actions Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <MoreVertical className="w-4 h-4 text-gray-400" />
          </button>

          <AnimatePresence>
            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-full mt-1 w-48 rounded-lg bg-gray-800 border border-white/10 shadow-xl z-20 overflow-hidden"
                >
                  <button
                    onClick={() => { onViewActivity(user); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-300 hover:bg-white/5 flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" /> View Activity
                  </button>
                  <button
                    onClick={() => { onEdit(user); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-300 hover:bg-white/5 flex items-center gap-2"
                  >
                    <Edit2 className="w-4 h-4" /> Edit User
                  </button>
                  <button
                    onClick={() => { onChangeRole(user); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-300 hover:bg-white/5 flex items-center gap-2"
                  >
                    <UserCog className="w-4 h-4" /> Change Role
                  </button>
                  <button
                    onClick={() => { onChangeStatus(user); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-300 hover:bg-white/5 flex items-center gap-2"
                  >
                    {user.status === 'active' ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                    {user.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => { onResetPassword(user); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-300 hover:bg-white/5 flex items-center gap-2"
                  >
                    <Key className="w-4 h-4" /> Reset Password
                  </button>
                  <div className="border-t border-white/10" />
                  <button
                    onClick={() => { onDelete(user); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" /> Delete User
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

// Stats card component
const StatsCard: React.FC<{
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  subtext?: string;
}> = ({ label, value, icon, color, subtext }) => (
  <div className={`glass-effect rounded-lg border border-white/10 p-4`}>
    <div className="flex items-center justify-between mb-2">
      <div className={`p-2 rounded-lg ${color}`}>
        {icon}
      </div>
    </div>
    <h3 className="text-2xl font-bold text-white">{value}</h3>
    <p className="text-sm text-gray-400">{label}</p>
    {subtext && <p className="text-xs text-gray-500 mt-1">{subtext}</p>}
  </div>
);

// Main component
const UserManagementPanel: React.FC = () => {
  // State
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());

  // Filters
  const [filters, setFilters] = useState<UserFilters>({
    page: 1,
    limit: 20,
    search: '',
    role: 'all',
    status: 'all',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [showFilters, setShowFilters] = useState(false);

  // Pagination
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });

  // Modals
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState<User | null>(null);
  const [showStatusModal, setShowStatusModal] = useState<User | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<User | null>(null);
  const [showActivityModal, setShowActivityModal] = useState<User | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);

  // Fetch users - stable function that reads filters from ref
  const filtersRef = React.useRef(filters);
  filtersRef.current = filters;

  const fetchUsers = useCallback(async (customFilters?: typeof filters) => {
    try {
      setLoading(true);
      setError(null);
      const response = await userManagementService.getUsers(customFilters || filtersRef.current);
      setUsers(response.users);
      setPagination(response.pagination);
    } catch (err: any) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const data = await userManagementService.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }, []);

  // Initial load - only runs once
  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, []);

  // Refetch when filters change (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchUsers(filters);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [filters, fetchUsers]);

  // Handlers
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }));
  };

  const handleFilterChange = (key: keyof UserFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleSelectUser = (id: string, selected: boolean) => {
    setSelectedUsers(prev => {
      const next = new Set(prev);
      if (selected) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedUsers(new Set(users.map(u => u._id)));
    } else {
      setSelectedUsers(new Set());
    }
  };

  const handleExport = async () => {
    try {
      await userManagementService.downloadExport();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const handleChangeRole = async (userId: string, role: 'user' | 'manager' | 'admin') => {
    try {
      await userManagementService.changeRole(userId, role);
      await fetchUsers();
      await fetchStats();
      setShowRoleModal(null);
    } catch (err: any) {
      alert(err.message || 'Failed to change role');
    }
  };

  const handleChangeStatus = async (userId: string, status: 'active' | 'inactive' | 'suspended') => {
    try {
      await userManagementService.changeStatus(userId, status);
      await fetchUsers();
      await fetchStats();
      setShowStatusModal(null);
    } catch (err: any) {
      alert(err.message || 'Failed to change status');
    }
  };

  const handleDeleteUser = async (userId: string, permanent: boolean = false) => {
    try {
      await userManagementService.deleteUser(userId, permanent);
      await fetchUsers();
      await fetchStats();
      setShowDeleteModal(null);
    } catch (err: any) {
      alert(err.message || 'Failed to delete user');
    }
  };

  const handleBulkAction = async (action: string, role?: string) => {
    try {
      await userManagementService.bulkAction({
        userIds: Array.from(selectedUsers),
        action: action as any,
        role: role as any,
      });
      await fetchUsers();
      await fetchStats();
      setSelectedUsers(new Set());
      setShowBulkModal(false);
    } catch (err: any) {
      alert(err.message || 'Failed to perform bulk action');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-purple-400" />
            User Management
          </h2>
          <p className="text-gray-400 text-sm mt-1">Manage user accounts, roles, and permissions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-sm flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-lg bg-purple-500 hover:bg-purple-600 text-white text-sm flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <StatsCard
            label="Total Users"
            value={stats.overview.totalUsers}
            icon={<Users className="w-5 h-5 text-purple-400" />}
            color="bg-purple-500/20"
          />
          <StatsCard
            label="Active"
            value={stats.overview.activeUsers}
            icon={<UserCheck className="w-5 h-5 text-green-400" />}
            color="bg-green-500/20"
          />
          <StatsCard
            label="Inactive"
            value={stats.overview.inactiveUsers}
            icon={<UserX className="w-5 h-5 text-gray-400" />}
            color="bg-gray-500/20"
          />
          <StatsCard
            label="Admins"
            value={stats.roleDistribution.find(r => r.role === 'admin')?.count || 0}
            icon={<ShieldAlert className="w-5 h-5 text-red-400" />}
            color="bg-red-500/20"
          />
          <StatsCard
            label="Managers"
            value={stats.roleDistribution.find(r => r.role === 'manager')?.count || 0}
            icon={<ShieldCheck className="w-5 h-5 text-blue-400" />}
            color="bg-blue-500/20"
          />
          <StatsCard
            label="New (30d)"
            value={stats.recentRegistrations}
            icon={<Plus className="w-5 h-5 text-cyan-400" />}
            color="bg-cyan-500/20"
          />
        </div>
      )}

      {/* Search and Filters */}
      <div className="glass-effect rounded-lg border border-white/10 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search users by name, email, or username..."
              value={filters.search}
              onChange={handleSearch}
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2">
            <select
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
              className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-gray-300 text-sm focus:outline-none focus:border-purple-500/50"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="user">User</option>
            </select>

            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-gray-300 text-sm focus:outline-none focus:border-purple-500/50"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>

            <button
              onClick={() => fetchUsers()}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedUsers.size > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <span>{selectedUsers.size} user(s) selected</span>
              <button
                onClick={() => setSelectedUsers(new Set())}
                className="text-purple-400 hover:text-purple-300"
              >
                Clear
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBulkAction('activate')}
                className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-sm hover:bg-green-500/30 transition-colors"
              >
                Activate
              </button>
              <button
                onClick={() => handleBulkAction('deactivate')}
                className="px-3 py-1.5 rounded-lg bg-gray-500/20 text-gray-400 text-sm hover:bg-gray-500/30 transition-colors"
              >
                Deactivate
              </button>
              <button
                onClick={() => setShowBulkModal(true)}
                className="px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 text-sm hover:bg-blue-500/30 transition-colors"
              >
                Change Role
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-sm hover:bg-red-500/30 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User List */}
      <div className="space-y-3">
        {/* Select All */}
        {users.length > 0 && (
          <div className="flex items-center gap-2 px-4 text-sm text-gray-400">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={selectedUsers.size === users.length && users.length > 0}
                onChange={(e) => handleSelectAll(e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-white/5 text-purple-500 focus:ring-purple-500/50 mr-2"
              />
              Select All
            </label>
            <span className="text-gray-500">
              ({pagination.total} total users)
            </span>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="flex items-center justify-center py-12 text-red-400">
            <AlertTriangle className="w-5 h-5 mr-2" />
            {error}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && users.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Users className="w-12 h-12 mb-4 opacity-50" />
            <p>No users found</p>
            <p className="text-sm text-gray-500 mt-1">Try adjusting your filters</p>
          </div>
        )}

        {/* User Cards */}
        {!loading && !error && users.map(user => (
          <UserCard
            key={user._id}
            user={user}
            selected={selectedUsers.has(user._id)}
            onSelect={handleSelectUser}
            onEdit={setEditingUser}
            onDelete={setShowDeleteModal}
            onChangeRole={setShowRoleModal}
            onChangeStatus={setShowStatusModal}
            onResetPassword={(u) => {
              if (confirm('Send password reset email to ' + u.email + '?')) {
                userManagementService.resetPassword(u._id, undefined, true);
              }
            }}
            onViewActivity={setShowActivityModal}
          />
        ))}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => handleFilterChange('page', Math.max(1, filters.page! - 1))}
            disabled={filters.page === 1}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <span className="text-gray-400 text-sm">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            onClick={() => handleFilterChange('page', Math.min(pagination.pages, filters.page! + 1))}
            disabled={filters.page === pagination.pages}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}

      {/* Role Change Modal */}
      <AnimatePresence>
        {showRoleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowRoleModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-gray-800 rounded-xl border border-white/10 p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-white mb-4">Change User Role</h3>
              <p className="text-gray-400 text-sm mb-4">
                Change role for <span className="text-white font-medium">{showRoleModal.email}</span>
              </p>
              <div className="space-y-2">
                {(['user', 'manager', 'admin'] as const).map(role => (
                  <button
                    key={role}
                    onClick={() => handleChangeRole(showRoleModal._id, role)}
                    className={`w-full p-3 rounded-lg border text-left transition-colors ${
                      showRoleModal.role === role
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-white/10 hover:border-white/20 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <RoleBadge role={role} />
                        <p className="text-xs text-gray-500 mt-1">
                          {role === 'admin' && 'Full system access'}
                          {role === 'manager' && 'Team and content management'}
                          {role === 'user' && 'Basic access'}
                        </p>
                      </div>
                      {showRoleModal.role === role && (
                        <Check className="w-5 h-5 text-purple-400" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowRoleModal(null)}
                className="w-full mt-4 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowDeleteModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-gray-800 rounded-xl border border-white/10 p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-full bg-red-500/20">
                  <AlertTriangle className="w-6 h-6 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Delete User</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">
                Are you sure you want to delete <span className="text-white font-medium">{showDeleteModal.email}</span>?
                This will deactivate the account.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(null)}
                  className="flex-1 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteUser(showDeleteModal._id, false)}
                  className="flex-1 px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white transition-colors"
                >
                  Deactivate
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Role Change Modal */}
      <AnimatePresence>
        {showBulkModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowBulkModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-gray-800 rounded-xl border border-white/10 p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-white mb-4">Bulk Change Role</h3>
              <p className="text-gray-400 text-sm mb-4">
                Change role for {selectedUsers.size} selected user(s)
              </p>
              <div className="space-y-2">
                {(['user', 'manager', 'admin'] as const).map(role => (
                  <button
                    key={role}
                    onClick={() => handleBulkAction('changeRole', role)}
                    className="w-full p-3 rounded-lg border border-white/10 hover:border-white/20 hover:bg-white/5 text-left transition-colors"
                  >
                    <RoleBadge role={role} />
                    <p className="text-xs text-gray-500 mt-1">
                      {role === 'admin' && 'Full system access'}
                      {role === 'manager' && 'Team and content management'}
                      {role === 'user' && 'Basic access'}
                    </p>
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowBulkModal(false)}
                className="w-full mt-4 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserManagementPanel;
