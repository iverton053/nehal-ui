/**
 * Accept Invitation Page - Allow invited users to set up their account
 */

import React, { useState, useEffect } from 'react';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { setAuthToken } from '../utils/authStorage';
import teamService from '../services/teamService';

interface InvitationDetails {
  email: string;
  name: string;
  role: string;
  teamName: string | null;
  inviterName: string;
  expiresAt: string;
}

const AcceptInvitationPage: React.FC = () => {
  const { login } = useCustomAuthStore();

  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);

  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
    username: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Get token from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tokenParam = urlParams.get('token');
    setToken(tokenParam);

    if (tokenParam) {
      fetchInvitationDetails(tokenParam);
    } else {
      setError('No invitation token provided');
      setLoading(false);
    }
  }, []);

  const fetchInvitationDetails = async (inviteToken: string) => {
    try {
      const result = await teamService.getInvitationDetails(inviteToken);

      if (result.success && result.invitation) {
        setInvitation(result.invitation);
      } else {
        setError(result.error || 'Invalid or expired invitation');
      }
    } catch (err) {
      setError('Failed to load invitation details');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    } else if (!/[A-Z]/.test(formData.password)) {
      errors.password = 'Password must contain at least one uppercase letter';
    } else if (!/[0-9]/.test(formData.password)) {
      errors.password = 'Password must contain at least one number';
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (formData.username && formData.username.length < 3) {
      errors.username = 'Username must be at least 3 characters';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm() || !token) return;

    setSubmitting(true);
    setError(null);

    try {
      const result = await teamService.acceptInvitation(
        token,
        formData.password,
        formData.username || undefined
      );

      if (result.success && result.token) {
        // Store tokens using centralized utility
        setAuthToken(result.token);
        if (result.refreshToken) {
          localStorage.setItem('iverton_refresh_token', result.refreshToken);
        }

        // Update auth store
        if (result.user) {
          login(result.token, result.user);
        }

        setSuccess(true);

        // Redirect to dashboard after a short delay
        setTimeout(() => {
          window.location.href = '/';
        }, 2000);
      } else {
        setError(result.error || 'Failed to accept invitation');
      }
    } catch (err) {
      setError('Failed to accept invitation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleDescription = (role: string) => {
    const descriptions: Record<string, string> = {
      owner: 'Full control over team settings and members',
      admin: 'Manage team settings, members, and all content',
      manager: 'Assign tasks, approve content, and manage workflows',
      member: 'Create and edit content within the team',
      viewer: 'View-only access to team content and analytics',
      guest: 'Limited temporary access to specific content',
    };
    return descriptions[role] || 'Access to team features';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-violet-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (error && !invitation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="glass rounded-2xl p-8 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
              <i className="fas fa-exclamation-triangle text-4xl text-red-400"></i>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Invalid Invitation</h1>
            <p className="text-gray-400 mb-6">{error}</p>
            <a
              href="/"
              className="inline-block bg-violet-600 hover:bg-violet-700 px-6 py-3 rounded-lg font-medium text-white transition"
            >
              Go to Login
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="glass rounded-2xl p-8 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/10 flex items-center justify-center">
              <i className="fas fa-check-circle text-4xl text-green-400"></i>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Welcome to Iverton AI!</h1>
            <p className="text-gray-400 mb-4">
              Your account has been activated successfully.
            </p>
            <p className="text-violet-400">Redirecting to dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-1/4 w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 -right-1/4 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-lg w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-block bg-gradient-to-br from-violet-500 to-purple-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">I</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Join the Team</h1>
        </div>

        <div className="glass rounded-2xl p-8">
          {/* Invitation Info */}
          {invitation && (
            <div className="mb-8">
              <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4 mb-6">
                <p className="text-gray-300 text-sm mb-2">
                  <span className="text-violet-400 font-medium">{invitation.inviterName}</span> has invited you to join
                </p>
                <p className="text-xl font-semibold text-white">
                  {invitation.teamName || 'their organization'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Your Role</p>
                  <p className="text-white font-medium capitalize">{invitation.role}</p>
                </div>
                <div>
                  <p className="text-gray-400">Email</p>
                  <p className="text-white font-medium">{invitation.email}</p>
                </div>
              </div>

              <p className="text-gray-400 text-xs mt-4">
                {getRoleDescription(invitation.role)}
              </p>
            </div>
          )}

          {/* Account Setup Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Username (optional)
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder={invitation?.email?.split('@')[0] || 'Choose a username'}
                className={`w-full bg-gray-800/50 border ${
                  formErrors.username ? 'border-red-500' : 'border-gray-700'
                } rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none`}
              />
              {formErrors.username && (
                <p className="text-red-400 text-sm mt-1">{formErrors.username}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Password <span className="text-red-400">*</span>
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Create a secure password"
                className={`w-full bg-gray-800/50 border ${
                  formErrors.password ? 'border-red-500' : 'border-gray-700'
                } rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none`}
              />
              {formErrors.password && (
                <p className="text-red-400 text-sm mt-1">{formErrors.password}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">
                At least 8 characters with uppercase and number
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Confirm Password <span className="text-red-400">*</span>
              </label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Confirm your password"
                className={`w-full bg-gray-800/50 border ${
                  formErrors.confirmPassword ? 'border-red-500' : 'border-gray-700'
                } rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none`}
              />
              {formErrors.confirmPassword && (
                <p className="text-red-400 text-sm mt-1">{formErrors.confirmPassword}</p>
              )}
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-center gap-2">
                <i className="fas fa-exclamation-circle text-red-400"></i>
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed py-3.5 rounded-lg font-semibold text-white transition flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  Creating Account...
                </>
              ) : (
                <>
                  <i className="fas fa-user-check"></i>
                  Accept Invitation & Create Account
                </>
              )}
            </button>
          </form>

          <p className="text-gray-500 text-xs text-center mt-6">
            By accepting this invitation, you agree to our{' '}
            <a href="/terms" className="text-violet-400 hover:underline">Terms of Service</a>{' '}
            and{' '}
            <a href="/privacy" className="text-violet-400 hover:underline">Privacy Policy</a>
          </p>
        </div>

        {/* Already have account */}
        <p className="text-center text-gray-400 mt-6">
          Already have an account?{' '}
          <a href="/" className="text-violet-400 hover:underline">Sign in</a>
        </p>
      </div>
    </div>
  );
};

export default AcceptInvitationPage;
