/**
 * useTaskTimer Hook
 *
 * Enables starting time tracking directly from tasks.
 * Bridges Tasks and Time Tracking sections.
 */

import { useCallback, useState, useEffect } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface TaskTimerSession {
  id: string;
  taskId: string;
  taskTitle: string;
  projectId?: string;
  projectName?: string;
  clientId?: string;
  clientName?: string;
  userId: string;
  userName: string;
  startTime: string;
  isActive: boolean;
  description?: string;
  isBillable: boolean;
}

export interface StartTimerOptions {
  taskId: string;
  taskTitle: string;
  description?: string;
  projectId?: string;
  projectName?: string;
  clientId?: string;
  clientName?: string;
  isBillable?: boolean;
}

export interface StopTimerResult {
  success: boolean;
  timeEntryId?: string;
  hours?: number;
  error?: string;
}

const STORAGE_KEY = 'task_timer_sessions';

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `timer-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Calculate hours between two dates
 */
function calculateHours(startTime: string, endTime: string): number {
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  const hours = (end - start) / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100; // Round to 2 decimals
}

/**
 * Format duration for display
 */
export function formatDuration(startTime: string): string {
  const start = new Date(startTime).getTime();
  const now = Date.now();
  const seconds = Math.floor((now - start) / 1000);

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

export const useTaskTimer = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  const [activeSessions, setActiveSessions] = useState<TaskTimerSession[]>([]);
  const [loading, setLoading] = useState(false);

  /**
   * Load active sessions from storage
   */
  const loadSessions = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const sessions = JSON.parse(stored) as TaskTimerSession[];
        // Filter to only active sessions
        setActiveSessions(sessions.filter((s) => s.isActive));
      }
    } catch (error) {
      console.error('Error loading timer sessions:', error);
    }
  }, []);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  /**
   * Save sessions to storage
   */
  const saveSessions = useCallback((sessions: TaskTimerSession[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
      setActiveSessions(sessions.filter((s) => s.isActive));
    } catch (error) {
      console.error('Error saving timer sessions:', error);
    }
  }, []);

  /**
   * Check if a task has an active timer
   */
  const hasActiveTimer = useCallback(
    (taskId: string): boolean => {
      return activeSessions.some((s) => s.taskId === taskId && s.isActive);
    },
    [activeSessions]
  );

  /**
   * Get active timer for a task
   */
  const getActiveTimer = useCallback(
    (taskId: string): TaskTimerSession | undefined => {
      return activeSessions.find((s) => s.taskId === taskId && s.isActive);
    },
    [activeSessions]
  );

  /**
   * Get all active timers
   */
  const getAllActiveTimers = useCallback((): TaskTimerSession[] => {
    return activeSessions.filter((s) => s.isActive);
  }, [activeSessions]);

  /**
   * Start a timer for a task
   */
  const startTimer = useCallback(
    (options: StartTimerOptions): TaskTimerSession | null => {
      const {
        taskId,
        taskTitle,
        description,
        projectId,
        projectName,
        clientId,
        clientName,
        isBillable = true,
      } = options;

      // Check if timer already running for this task
      if (hasActiveTimer(taskId)) {
        console.warn('Timer already running for this task');
        return getActiveTimer(taskId) || null;
      }

      const userId = authUser?.id || 'unknown-user';
      const userName = authUser?.full_name || authUser?.email || 'Unknown User';

      const session: TaskTimerSession = {
        id: generateId(),
        taskId,
        taskTitle,
        projectId: projectId || selectedClient?.id,
        projectName: projectName || selectedClient?.name || selectedClient?.company,
        clientId: clientId || selectedClient?.id,
        clientName: clientName || selectedClient?.name || selectedClient?.company,
        userId,
        userName,
        startTime: new Date().toISOString(),
        isActive: true,
        description: description || taskTitle,
        isBillable,
      };

      // Get existing sessions
      let sessions: TaskTimerSession[] = [];
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          sessions = JSON.parse(stored);
        }
      } catch (error) {
        // Ignore parse errors
      }

      // Add new session
      sessions.push(session);
      saveSessions(sessions);

      // Log activity
      addActivity({
        type: 'new',
        icon: 'Clock',
        message: `Timer started: ${taskTitle}`,
        details: `${userName} started tracking time for task`,
        sectionId: 'time-tracking',
      });

      return session;
    },
    [authUser, selectedClient, hasActiveTimer, getActiveTimer, saveSessions, addActivity]
  );

  /**
   * Stop a timer and create time entry
   */
  const stopTimer = useCallback(
    async (sessionId: string): Promise<StopTimerResult> => {
      setLoading(true);

      try {
        // Get sessions
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
          return { success: false, error: 'No active sessions found' };
        }

        const sessions: TaskTimerSession[] = JSON.parse(stored);
        const sessionIndex = sessions.findIndex((s) => s.id === sessionId);

        if (sessionIndex === -1) {
          return { success: false, error: 'Session not found' };
        }

        const session = sessions[sessionIndex];
        const endTime = new Date().toISOString();
        const hours = calculateHours(session.startTime, endTime);

        // Mark session as inactive
        sessions[sessionIndex].isActive = false;
        saveSessions(sessions);

        // Create time entry via API
        const token = getAuthToken();

        const response = await fetch('/api/time-tracking', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            description: session.description || session.taskTitle,
            hours,
            date: new Date().toISOString().split('T')[0],
            relatedTo: {
              entityType: 'Task',
              entityId: session.taskId,
            },
            isBillable: session.isBillable,
            category: 'other',
            tags: ['task-timer'],
            internalNotes: `Timer session: ${session.startTime} to ${endTime}`,
          }),
        });

        let timeEntryId: string | undefined;
        if (response.ok) {
          const data = await response.json();
          timeEntryId = data.id || data._id;
        }

        // Log activity
        addActivity({
          type: 'new',
          icon: 'Clock',
          message: `Timer stopped: ${session.taskTitle}`,
          details: `${session.userName} logged ${hours.toFixed(2)} hours`,
          sectionId: 'time-tracking',
        });

        return {
          success: true,
          timeEntryId,
          hours,
        };
      } catch (error: any) {
        console.error('Error stopping timer:', error);
        return {
          success: false,
          error: error.message || 'Failed to stop timer',
        };
      } finally {
        setLoading(false);
      }
    },
    [saveSessions, addActivity]
  );

  /**
   * Stop timer by task ID
   */
  const stopTimerByTask = useCallback(
    async (taskId: string): Promise<StopTimerResult> => {
      const session = getActiveTimer(taskId);
      if (!session) {
        return { success: false, error: 'No active timer for this task' };
      }
      return stopTimer(session.id);
    },
    [getActiveTimer, stopTimer]
  );

  /**
   * Cancel a timer without creating time entry
   */
  const cancelTimer = useCallback(
    (sessionId: string): boolean => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return false;

        const sessions: TaskTimerSession[] = JSON.parse(stored);
        const session = sessions.find((s) => s.id === sessionId);
        const updatedSessions = sessions.filter((s) => s.id !== sessionId);
        saveSessions(updatedSessions);

        if (session) {
          addActivity({
            type: 'alert',
            icon: 'Clock',
            message: `Timer cancelled: ${session.taskTitle}`,
            details: `Timer was cancelled without logging time`,
            sectionId: 'tasks',
          });
        }

        return true;
      } catch (error) {
        console.error('Error cancelling timer:', error);
        return false;
      }
    },
    [saveSessions, addActivity]
  );

  /**
   * Toggle timer for a task (start if not running, stop if running)
   */
  const toggleTimer = useCallback(
    async (options: StartTimerOptions): Promise<{ started: boolean; result?: StopTimerResult }> => {
      const existingTimer = getActiveTimer(options.taskId);

      if (existingTimer) {
        const result = await stopTimer(existingTimer.id);
        return { started: false, result };
      } else {
        startTimer(options);
        return { started: true };
      }
    },
    [getActiveTimer, startTimer, stopTimer]
  );

  return {
    // State
    activeSessions,
    loading,

    // Queries
    hasActiveTimer,
    getActiveTimer,
    getAllActiveTimers,

    // Actions
    startTimer,
    stopTimer,
    stopTimerByTask,
    cancelTimer,
    toggleTimer,

    // Utilities
    formatDuration,
    loadSessions,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useTaskTimer;
