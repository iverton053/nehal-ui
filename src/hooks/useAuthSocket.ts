import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { WS_URL } from '../config/api';

/**
 * Hook for handling auth-related WebSocket events
 * Listens for force logout events when another device signs in
 */
export function useAuthSocket() {
  const socketRef = useRef<Socket | null>(null);
  const { token, isAuthenticated, signOut } = useCustomAuthStore();

  const handleForceLogout = useCallback(async (data: { reason: string; timestamp: Date }) => {
    console.warn('Force logout received:', data.reason);

    // Show alert to user before logging out
    alert(data.reason || 'You have been logged out because another device signed in with your account.');

    // Clear auth state and redirect to login
    await signOut();

    // Redirect to login page
    window.location.href = '/login';
  }, [signOut]);

  useEffect(() => {
    // Only connect if authenticated
    if (!isAuthenticated || !token) {
      return;
    }

    // Determine WebSocket URL
    const wsUrl = WS_URL || (window.location.protocol === 'https:'
      ? `wss://${window.location.host}`
      : `ws://${window.location.host}`);

    // Connect to WebSocket with auth token
    socketRef.current = io(wsUrl, {
      transports: ['websocket', 'polling'],
      auth: {
        token: token
      },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Auth socket connected');
    });

    socket.on('disconnect', (reason) => {
      console.log('Auth socket disconnected:', reason);
    });

    // Listen for force logout event
    socket.on('auth:force_logout', handleForceLogout);

    socket.on('connect_error', (error) => {
      console.warn('Auth socket connection error:', error.message);
    });

    // Cleanup on unmount or when auth state changes
    return () => {
      if (socketRef.current) {
        socketRef.current.off('auth:force_logout', handleForceLogout);
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [isAuthenticated, token, handleForceLogout]);

  return {
    isConnected: socketRef.current?.connected || false,
  };
}

export default useAuthSocket;
