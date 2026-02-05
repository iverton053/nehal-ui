/**
 * Pending Invitations Panel - Manage pending team invitations
 */

import React, { useState, useEffect } from 'react';
import { Team } from '../../services/teamService';
import teamService from '../../services/teamService';

interface PendingInvitation {
  id: string;
  email: string;
  name: string;
  role: string;
  invitedAt: string;
  expiresAt: string;
  isExpired: boolean;
}

interface PendingInvitationsPanelProps {
  team: Team | null;
  onInviteMember: () => void;
}

const PendingInvitationsPanel: React.FC<PendingInvitationsPanelProps> = ({
  team,
  onInviteMember,
}) => {
  const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (team) {
      loadPendingInvitations();
    }
  }, [team]);

  const loadPendingInvitations = async () => {
    if (!team) return;

    const teamId = team._id || team.id;
    if (!teamId) return;

    setLoading(true);
    setError(null);

    try {
      const result = await teamService.getPendingInvitations(teamId);

      if (result.success && result.invitations) {
        setInvitations(result.invitations);
      } else {
        setError(result.error || 'Failed to load invitations');
      }
    } catch (err) {
      setError('Failed to load pending invitations');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (invitationId: string) => {
    if (!team) return;

    const teamId = team._id || team.id;
    if (!teamId) return;

    setActionLoading(invitationId);
    try {
      const result = await teamService.resendInvitation(teamId, invitationId);

      if (result.success) {
        // Update the invitation in the list
        setInvitations(prev =>
          prev.map(inv =>
            inv.id === invitationId
              ? { ...inv, expiresAt: result.expiresAt?.toString() || inv.expiresAt, isExpired: false }
              : inv
          )
        );
      } else {
        setError(result.error || 'Failed to resend invitation');
      }
    } catch (err) {
      setError('Failed to resend invitation');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (invitationId: string, email: string) => {
    if (!team) return;

    const teamId = team._id || team.id;
    if (!teamId) return;

    if (!window.confirm(`Are you sure you want to cancel the invitation for ${email}?`)) {
      return;
    }

    setActionLoading(invitationId);
    try {
      const result = await teamService.cancelInvitation(teamId, invitationId);

      if (result.success) {
        setInvitations(prev => prev.filter(inv => inv.id !== invitationId));
      } else {
        setError(result.error || 'Failed to cancel invitation');
      }
    } catch (err) {
      setError('Failed to cancel invitation');
    } finally {
      setActionLoading(null);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'manager': return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'member': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      case 'viewer': return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
      case 'guest': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();

    if (diff <= 0) return 'Expired';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h remaining`;
    return 'Expiring soon';
  };

  if (!team) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-800/50 flex items-center justify-center">
          <i className="fas fa-envelope text-4xl text-gray-500"></i>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Select a Team</h3>
        <p className="text-gray-400 max-w-md mx-auto">
          Choose a team from the Teams tab to view pending invitations.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Pending Invitations ({invitations.length})
          </h3>
          <p className="text-gray-400 text-sm">
            Manage invitations that haven't been accepted yet
          </p>
        </div>
        <button
          onClick={onInviteMember}
          className="bg-violet-600 hover:bg-violet-700 px-4 py-2.5 rounded-lg font-medium transition flex items-center gap-2 w-fit"
        >
          <i className="fas fa-paper-plane"></i>
          Send New Invitation
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <i className="fas fa-exclamation-circle text-red-400"></i>
            <p className="text-red-400">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300">
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-500"></div>
        </div>
      ) : invitations.length > 0 ? (
        <div className="space-y-3">
          {invitations.map((invitation) => (
            <div
              key={invitation.id}
              className={`glass rounded-xl p-5 ${
                invitation.isExpired ? 'opacity-60' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center">
                    <i className="fas fa-user-clock text-gray-300"></i>
                  </div>
                  <div>
                    <p className="font-medium text-white">{invitation.name}</p>
                    <p className="text-gray-400 text-sm">{invitation.email}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs border ${getRoleColor(invitation.role)}`}>
                        {invitation.role.charAt(0).toUpperCase() + invitation.role.slice(1)}
                      </span>
                      <span className="text-gray-500 text-xs">
                        Invited {formatDate(invitation.invitedAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {invitation.isExpired ? (
                    <span className="px-3 py-1 bg-red-500/10 text-red-400 rounded-full text-sm">
                      <i className="fas fa-clock mr-1.5"></i>
                      Expired
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-yellow-500/10 text-yellow-400 rounded-full text-sm">
                      <i className="fas fa-hourglass-half mr-1.5"></i>
                      {getTimeRemaining(invitation.expiresAt)}
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t border-gray-700/50">
                <button
                  onClick={() => handleResend(invitation.id)}
                  disabled={actionLoading === invitation.id}
                  className="px-4 py-2 text-sm bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 rounded-lg transition flex items-center gap-2 disabled:opacity-50"
                >
                  {actionLoading === invitation.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-violet-400 border-t-transparent"></div>
                  ) : (
                    <i className="fas fa-redo"></i>
                  )}
                  Resend
                </button>
                <button
                  onClick={() => handleCancel(invitation.id, invitation.email)}
                  disabled={actionLoading === invitation.id}
                  className="px-4 py-2 text-sm bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition flex items-center gap-2 disabled:opacity-50"
                >
                  <i className="fas fa-times"></i>
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-800/50 flex items-center justify-center">
            <i className="fas fa-envelope-open text-2xl text-gray-500"></i>
          </div>
          <h4 className="text-lg font-medium text-white mb-1">No Pending Invitations</h4>
          <p className="text-gray-400 text-sm mb-4">
            All invitations have been accepted or expired.
          </p>
          <button
            onClick={onInviteMember}
            className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-lg transition text-sm"
          >
            <i className="fas fa-paper-plane mr-2"></i>
            Send Invitation
          </button>
        </div>
      )}

      {/* Info Card */}
      <div className="glass rounded-xl p-4">
        <div className="flex items-start gap-3">
          <i className="fas fa-info-circle text-blue-400 mt-0.5"></i>
          <div>
            <h4 className="text-white font-medium text-sm mb-1">How invitations work</h4>
            <ul className="text-gray-400 text-xs space-y-1">
              <li>Invited users receive an email with a link to create their account</li>
              <li>Invitations expire after 7 days - you can resend to extend the expiry</li>
              <li>Once accepted, users will appear in the Members tab</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PendingInvitationsPanel;
