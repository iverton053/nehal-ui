import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ClientPortalAuth from './ClientPortalAuth';
import ClientPortalDashboard from './ClientPortalDashboard';
import { ClientPortalUser, ClientPortal } from '../../types/clientPortal';
import { API_BASE_URL } from '../../config/api';
import { clientPortalService } from '../../services/clientPortalService';

interface ClientPortalRouterProps {
  portalId: string;
  subdomain?: string;
  customDomain?: string;
}

interface AuthState {
  user: ClientPortalUser | null;
  portal: ClientPortal | null;
  token: string | null;
  isLoading: boolean;
}

const ClientPortalRouter: React.FC<ClientPortalRouterProps> = ({ 
  portalId, 
  subdomain, 
  customDomain 
}) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    portal: null,
    token: null,
    isLoading: true
  });

  useEffect(() => {
    // Check for existing auth token and validate with backend
    const checkAuthToken = async () => {
      const token = localStorage.getItem(`portal_token_${portalId}`);
      const savedUser = localStorage.getItem(`portal_user_${portalId}`);
      const savedPortal = localStorage.getItem(`portal_data_${portalId}`);

      if (!token) {
        setAuthState(prev => ({ ...prev, isLoading: false }));
        return;
      }

      try {
        // Validate token with backend
        const response = await fetch(`${API_BASE_URL}/client-portals/validate-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ portalId, token })
        });

        const result = await response.json();

        if (result.success && result.data?.valid) {
          // Token is valid - restore session
          let user = null;
          let portal = null;

          // Try to restore user and portal from localStorage
          if (savedUser) {
            try { user = JSON.parse(savedUser); } catch (e) {}
          }
          if (savedPortal) {
            try { portal = JSON.parse(savedPortal); } catch (e) {}
          }

          // If we don't have portal data, fetch it
          if (!portal) {
            const portalResult = await clientPortalService.getPortal(portalId);
            if (portalResult.success && portalResult.data) {
              portal = portalResult.data;
              localStorage.setItem(`portal_data_${portalId}`, JSON.stringify(portal));
            }
          }

          if (user && portal) {
            setAuthState({
              user,
              portal,
              token,
              isLoading: false
            });
            return;
          }
        }

        // Token invalid or expired - clear storage and show login
        localStorage.removeItem(`portal_token_${portalId}`);
        localStorage.removeItem(`portal_user_${portalId}`);
        localStorage.removeItem(`portal_data_${portalId}`);
        setAuthState(prev => ({ ...prev, isLoading: false }));

      } catch (err) {
        console.error('Token validation error:', err);
        // On error, clear potentially stale data and show login
        localStorage.removeItem(`portal_token_${portalId}`);
        setAuthState(prev => ({ ...prev, isLoading: false }));
      }
    };

    checkAuthToken();
  }, [portalId]);

  const handleAuthSuccess = (user: ClientPortalUser, portal: ClientPortal, token: string) => {
    // Save to localStorage for session persistence
    localStorage.setItem(`portal_token_${portalId}`, token);
    localStorage.setItem(`portal_user_${portalId}`, JSON.stringify(user));
    localStorage.setItem(`portal_data_${portalId}`, JSON.stringify(portal));

    setAuthState({
      user,
      portal,
      token,
      isLoading: false
    });
  };

  const handleLogout = () => {
    // Clear all stored session data
    localStorage.removeItem(`portal_token_${portalId}`);
    localStorage.removeItem(`portal_user_${portalId}`);
    localStorage.removeItem(`portal_data_${portalId}`);

    setAuthState({
      user: null,
      portal: null,
      token: null,
      isLoading: false
    });
  };

  // Loading screen
  if (authState.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading portal...</p>
        </motion.div>
      </div>
    );
  }

  // Show authentication if no user is logged in
  if (!authState.user || !authState.portal) {
    return (
      <ClientPortalAuth
        portalId={portalId}
        portalSlug={subdomain || portalId}
        onAuthSuccess={handleAuthSuccess}
        branding={authState.portal?.branding}
      />
    );
  }

  // Show dashboard if user is authenticated
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key="dashboard"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <ClientPortalDashboard
          user={authState.user}
          portal={authState.portal}
          onLogout={handleLogout}
        />
      </motion.div>
    </AnimatePresence>
  );
};

export default ClientPortalRouter;