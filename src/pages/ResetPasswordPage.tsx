import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Icon from '../components/Icon';
import AuthLayout from '../components/auth/AuthLayout';

const ResetPasswordPage: React.FC = () => {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tokenParam = urlParams.get('token');
    setToken(tokenParam);
  }, []);

  const validatePassword = (pwd: string): string[] => {
    const errors: string[] = [];
    if (pwd.length < 8) errors.push('At least 8 characters');
    if (!/[a-z]/.test(pwd)) errors.push('One lowercase letter');
    if (!/[A-Z]/.test(pwd)) errors.push('One uppercase letter');
    if (!/[0-9]/.test(pwd)) errors.push('One number');
    if (!/[!@#$%^&*]/.test(pwd)) errors.push('One special character (!@#$%^&*)');
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Invalid reset link. Please request a new password reset.');
      return;
    }

    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      setError('Password must contain: ' + passwordErrors.join(', '));
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
      } else {
        if (data.code === 'INVALID_RESET_TOKEN') {
          setError('This reset link has expired or is invalid. Please request a new one.');
        } else {
          setError(data.error || 'Failed to reset password');
        }
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const goToLogin = () => {
    window.location.href = '/';
  };

  if (!token) {
    return (
      <AuthLayout title="Invalid Link" subtitle="This reset link is not valid">
        <div className="text-center space-y-6">
          <div className="w-16 h-16 mx-auto bg-red-500/20 rounded-full flex items-center justify-center">
            <Icon name="AlertTriangle" className="w-8 h-8 text-red-400" />
          </div>

          <div>
            <p className="text-gray-400 text-sm">
              The password reset link is missing or invalid.
              Please request a new password reset from the login page.
            </p>
          </div>

          <button
            onClick={goToLogin}
            className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-medium rounded-lg transition-all duration-200"
          >
            Go to Login
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (success) {
    return (
      <AuthLayout title="Password Reset" subtitle="Your password has been updated">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-6"
        >
          <div className="w-16 h-16 mx-auto bg-green-500/20 rounded-full flex items-center justify-center">
            <Icon name="CheckCircle" className="w-8 h-8 text-green-400" />
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-2">Password Updated!</h3>
            <p className="text-gray-400 text-sm">
              Your password has been successfully reset.
              You can now sign in with your new password.
            </p>
          </div>

          <button
            onClick={goToLogin}
            className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-medium rounded-lg transition-all duration-200"
          >
            <div className="flex items-center justify-center space-x-2">
              <Icon name="LogIn" className="w-5 h-5" />
              <span>Sign In</span>
            </div>
          </button>
        </motion.div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset Password" subtitle="Enter your new password">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* New Password Field */}
        <div>
          <label htmlFor="new-password" className="block text-sm font-medium text-gray-300 mb-2">
            New Password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-colors pr-12"
              placeholder="Enter new password"
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <Icon name={showPassword ? 'EyeOff' : 'Eye'} className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Confirm Password Field */}
        <div>
          <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-300 mb-2">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError(null);
              }}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-colors pr-12"
              placeholder="Confirm new password"
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <Icon name={showConfirmPassword ? 'EyeOff' : 'Eye'} className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Password Requirements */}
        <div className="bg-gray-800/30 border border-gray-700 rounded-lg p-3">
          <p className="text-xs text-gray-400 mb-2">Password must contain:</p>
          <ul className="text-xs text-gray-500 space-y-1">
            <li className={password.length >= 8 ? 'text-green-400' : ''}>
              {password.length >= 8 ? '✓' : '○'} At least 8 characters
            </li>
            <li className={/[a-z]/.test(password) ? 'text-green-400' : ''}>
              {/[a-z]/.test(password) ? '✓' : '○'} One lowercase letter
            </li>
            <li className={/[A-Z]/.test(password) ? 'text-green-400' : ''}>
              {/[A-Z]/.test(password) ? '✓' : '○'} One uppercase letter
            </li>
            <li className={/[0-9]/.test(password) ? 'text-green-400' : ''}>
              {/[0-9]/.test(password) ? '✓' : '○'} One number
            </li>
            <li className={/[!@#$%^&*]/.test(password) ? 'text-green-400' : ''}>
              {/[!@#$%^&*]/.test(password) ? '✓' : '○'} One special character (!@#$%^&*)
            </li>
          </ul>
        </div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 bg-red-900/50 border border-red-700 rounded-lg"
          >
            <div className="flex items-center space-x-2">
              <Icon name="AlertCircle" className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          </motion.div>
        )}

        {/* Submit Button */}
        <motion.button
          type="submit"
          disabled={isLoading}
          whileHover={{ scale: isLoading ? 1 : 1.02 }}
          whileTap={{ scale: isLoading ? 1 : 0.98 }}
          className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-purple-500/50"
        >
          {isLoading ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Resetting...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center space-x-2">
              <Icon name="Key" className="w-5 h-5" />
              <span>Reset Password</span>
            </div>
          )}
        </motion.button>

        {/* Back to Login */}
        <div className="text-center">
          <button
            type="button"
            onClick={goToLogin}
            className="text-gray-400 hover:text-purple-400 text-sm transition-colors"
          >
            <span className="flex items-center justify-center space-x-1">
              <Icon name="ArrowLeft" className="w-4 h-4" />
              <span>Back to Sign In</span>
            </span>
          </button>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
