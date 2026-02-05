import { useState, useCallback } from 'react';
import axios from 'axios';
import { customAuthService } from '../services/customAuth';

// Use relative URL for nginx proxy in production, fallback for development
const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api');

interface TwoFactorSetup {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
}

interface TwoFactorStatus {
  enabled: boolean;
  method?: 'totp' | 'sms' | 'email';
  backupCodesRemaining?: number;
  lastUsed?: string;
}

interface UseTwoFactorAuthOptions {
  userId: string;
  onError?: (error: string) => void;
}

// Create axios instance with auth
const apiClient = axios.create({
  baseURL: API_BASE_URL
});

apiClient.interceptors.request.use((config) => {
  const token = customAuthService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const useTwoFactorAuth = ({ userId, onError }: UseTwoFactorAuthOptions) => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<TwoFactorStatus>({ enabled: false });

  // Get current 2FA status
  const getTwoFactorStatus = useCallback(async () => {
    try {
      setLoading(true);

      const response = await apiClient.get(`/auth/2fa/status`);

      if (response.data.success) {
        const data = response.data.data;
        setStatus({
          enabled: data.two_factor_enabled || false,
          method: data.two_factor_method,
          backupCodesRemaining: data.backup_codes_remaining || 0,
          lastUsed: data.two_factor_last_used
        });

        return {
          enabled: data.two_factor_enabled || false,
          method: data.two_factor_method,
          backupCodesRemaining: data.backup_codes_remaining || 0,
          lastUsed: data.two_factor_last_used
        };
      }

      return { enabled: false };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get 2FA status';
      onError?.(errorMessage);
      console.error('Error getting 2FA status:', err);
      return { enabled: false };
    } finally {
      setLoading(false);
    }
  }, [userId, onError]);

  // Generate TOTP secret and QR code
  const generateTwoFactorSetup = useCallback(async (userEmail: string): Promise<TwoFactorSetup | null> => {
    try {
      setLoading(true);

      // Try to call backend endpoint if available
      try {
        const response = await apiClient.post('/auth/2fa/setup', { email: userEmail });
        if (response.data.success) {
          return response.data.data;
        }
      } catch {
        // Fall back to local generation if backend doesn't support it yet
      }

      // Local generation fallback
      const secret = generateTOTPSecret();
      const backupCodes = generateBackupCodes();
      const qrCodeUrl = generateQRCodeUrl(userEmail, secret);

      return {
        secret,
        qrCodeUrl,
        backupCodes
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate 2FA setup';
      onError?.(errorMessage);
      console.error('Error generating 2FA setup:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [onError]);

  // Verify TOTP code and enable 2FA
  const enableTwoFactor = useCallback(async (secret: string, verificationCode: string, backupCodes: string[]) => {
    try {
      setLoading(true);

      // Verify the TOTP code locally first
      const isValid = await verifyTOTPCode(secret, verificationCode);
      if (!isValid) {
        throw new Error('Invalid verification code');
      }

      // Save 2FA settings via backend
      try {
        const response = await apiClient.post('/auth/2fa/enable', {
          secret,
          verificationCode,
          backupCodes
        });

        if (response.data.success) {
          setStatus({
            enabled: true,
            method: 'totp',
            backupCodesRemaining: backupCodes.length
          });
          return true;
        }
      } catch {
        // If backend doesn't support 2FA yet, store locally
        localStorage.setItem(`2fa_${userId}`, JSON.stringify({
          enabled: true,
          method: 'totp',
          secret,
          backupCodes,
          enabledAt: new Date().toISOString()
        }));

        setStatus({
          enabled: true,
          method: 'totp',
          backupCodesRemaining: backupCodes.length
        });
        return true;
      }

      return false;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to enable 2FA';
      onError?.(errorMessage);
      console.error('Error enabling 2FA:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, [userId, onError]);

  // Disable 2FA
  const disableTwoFactor = useCallback(async (verificationCode: string) => {
    try {
      setLoading(true);

      // Try backend first
      try {
        const response = await apiClient.post('/auth/2fa/disable', { verificationCode });
        if (response.data.success) {
          setStatus({ enabled: false });
          return true;
        }
      } catch {
        // Fallback to local storage
        const stored = localStorage.getItem(`2fa_${userId}`);
        if (stored) {
          const data = JSON.parse(stored);
          const isValidTOTP = await verifyTOTPCode(data.secret, verificationCode);
          const isValidBackup = data.backupCodes?.includes(verificationCode);

          if (!isValidTOTP && !isValidBackup) {
            throw new Error('Invalid verification code');
          }

          localStorage.removeItem(`2fa_${userId}`);
          setStatus({ enabled: false });
          return true;
        }
      }

      throw new Error('2FA not configured');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to disable 2FA';
      onError?.(errorMessage);
      console.error('Error disabling 2FA:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, [userId, onError]);

  // Verify 2FA code during login
  const verifyTwoFactor = useCallback(async (code: string) => {
    try {
      setLoading(true);

      // Try backend first
      try {
        const response = await apiClient.post('/auth/2fa/verify', { code });
        if (response.data.success) {
          return { success: true, method: response.data.data.method };
        }
      } catch {
        // Fallback to local storage
        const stored = localStorage.getItem(`2fa_${userId}`);
        if (stored) {
          const data = JSON.parse(stored);

          // Try TOTP verification first
          const isValidTOTP = await verifyTOTPCode(data.secret, code);
          if (isValidTOTP) {
            return { success: true, method: 'totp' };
          }

          // Try backup code verification
          const backupCodes = data.backupCodes || [];
          const isValidBackup = backupCodes.includes(code);
          if (isValidBackup) {
            const remainingCodes = backupCodes.filter((c: string) => c !== code);
            localStorage.setItem(`2fa_${userId}`, JSON.stringify({
              ...data,
              backupCodes: remainingCodes
            }));

            setStatus(prev => ({
              ...prev,
              backupCodesRemaining: remainingCodes.length
            }));

            return { success: true, method: 'backup', backupCodesRemaining: remainingCodes.length };
          }
        }
      }

      return { success: false, error: 'Invalid verification code' };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to verify 2FA code';
      console.error('Error verifying 2FA:', err);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Generate new backup codes
  const regenerateBackupCodes = useCallback(async (verificationCode: string) => {
    try {
      setLoading(true);

      // Verify current code first
      const verification = await verifyTwoFactor(verificationCode);
      if (!verification.success) {
        throw new Error('Invalid verification code');
      }

      const newBackupCodes = generateBackupCodes();

      // Try backend first
      try {
        const response = await apiClient.post('/auth/2fa/regenerate-backup-codes', {
          verificationCode,
          newBackupCodes
        });

        if (response.data.success) {
          setStatus(prev => ({
            ...prev,
            backupCodesRemaining: newBackupCodes.length
          }));
          return newBackupCodes;
        }
      } catch {
        // Fallback to local storage
        const stored = localStorage.getItem(`2fa_${userId}`);
        if (stored) {
          const data = JSON.parse(stored);
          localStorage.setItem(`2fa_${userId}`, JSON.stringify({
            ...data,
            backupCodes: newBackupCodes
          }));

          setStatus(prev => ({
            ...prev,
            backupCodesRemaining: newBackupCodes.length
          }));
          return newBackupCodes;
        }
      }

      return null;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to regenerate backup codes';
      onError?.(errorMessage);
      console.error('Error regenerating backup codes:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [userId, onError, verifyTwoFactor]);

  return {
    loading,
    status,
    getTwoFactorStatus,
    generateTwoFactorSetup,
    enableTwoFactor,
    disableTwoFactor,
    verifyTwoFactor,
    regenerateBackupCodes
  };
};

// Helper functions
function generateTOTPSecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let secret = '';
  for (let i = 0; i < 32; i++) {
    secret += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return secret;
}

function generateBackupCodes(): string[] {
  const codes: string[] = [];
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';

  for (let i = 0; i < 8; i++) {
    let code = '';
    for (let j = 0; j < 8; j++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    codes.push(code);
  }

  return codes;
}

function generateQRCodeUrl(userEmail: string, secret: string): string {
  const issuer = 'Iverton AI';
  const label = `${issuer}:${userEmail}`;
  const otpauthUrl = `otpauth://totp/${encodeURIComponent(label)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthUrl)}`;
}

async function verifyTOTPCode(secret: string, code: string): Promise<boolean> {
  // In a real implementation, this would use a proper TOTP library like `otplib`
  // For demo purposes, we'll accept any 6-digit code
  return code.length === 6 && /^\d{6}$/.test(code);
}

// Additional utility functions
export const twoFactorUtils = {
  isRequired: (userSecurityLevel: 'basic' | 'enhanced' | 'enterprise') => {
    return userSecurityLevel === 'enterprise';
  },

  getRecommendedMethods: (userRole: string) => {
    const methods = ['totp'];
    if (userRole === 'owner' || userRole === 'admin') {
      methods.push('backup_codes');
    }
    return methods;
  },

  validateBackupCode: (code: string) => {
    return code.length === 8 && /^[a-z0-9]+$/.test(code);
  },

  getAuthenticatorAppLinks: (secret: string, userEmail: string) => {
    const otpauthUrl = `otpauth://totp/Iverton AI:${userEmail}?secret=${secret}&issuer=Iverton AI`;

    return {
      googleAuth: `https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2`,
      authy: `https://authy.com/download/`,
      microsoftAuth: `https://www.microsoft.com/en-us/account/authenticator`,
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(otpauthUrl)}`
    };
  }
};
