/**
 * Team Management Store - Central state management for team operations
 * Integrates with existing agency store and provides team-specific functionality
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import teamService, { Team, TeamMember } from '../services/teamService';

interface TeamManagementState {
  // State
  teams: Team[];
  selectedTeam: Team | null;
  loading: boolean;
  error: string | null;

  // Statistics
  totalTeams: number;
  totalMembers: number;
  activeTeams: number;
  totalAssignments: number;

  // Actions - Team Operations
  loadTeams: () => Promise<void>;
  loadTeamById: (teamId: string) => Promise<void>;
  createTeam: (teamData: any) => Promise<boolean>;
  updateTeam: (teamId: string, updates: any) => Promise<boolean>;
  deleteTeam: (teamId: string, permanent?: boolean) => Promise<boolean>;
  selectTeam: (team: Team | null) => void;

  // Actions - Member Operations
  addTeamMember: (teamId: string, memberData: any) => Promise<boolean>;
  removeTeamMember: (teamId: string, memberId: string) => Promise<boolean>;
  updateMemberRole: (teamId: string, memberId: string, role: TeamMember['role']) => Promise<boolean>;
  updateMemberPermissions: (teamId: string, memberId: string, permissions: any) => Promise<boolean>;
  setMemberAvailability: (teamId: string, memberId: string, availabilityData: any) => Promise<boolean>;

  // Actions - Workload & Metrics
  loadTeamWorkload: (teamId: string) => Promise<void>;
  updateTeamWorkload: (teamId: string, workloadData: any) => Promise<boolean>;
  loadTeamMetrics: (teamId: string) => Promise<void>;
  calculateTeamMetrics: (teamId: string) => Promise<boolean>;

  // Actions - Utility
  clearError: () => void;
  refreshStats: () => void;
}

export const useTeamManagementStore = create<TeamManagementState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    teams: [],
    selectedTeam: null,
    loading: false,
    error: null,
    totalTeams: 0,
    totalMembers: 0,
    activeTeams: 0,
    totalAssignments: 0,

    // Team Operations
    loadTeams: async () => {
      set({ loading: true, error: null });

      try {
        const result = await teamService.getMyTeams();

        if (result.success && result.teams) {
          set({
            teams: result.teams,
            loading: false
          });

          // Update statistics
          get().refreshStats();
        } else {
          set({
            error: result.error || 'Failed to load teams',
            loading: false
          });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load teams',
          loading: false
        });
      }
    },

    loadTeamById: async (teamId: string) => {
      set({ loading: true, error: null });

      try {
        const result = await teamService.getTeamById(teamId);

        if (result.success && result.team) {
          // Update team in list and set as selected
          set((state) => ({
            teams: state.teams.map(t => t._id === teamId ? result.team! : t),
            selectedTeam: result.team,
            loading: false
          }));
        } else {
          set({
            error: result.error || 'Failed to load team',
            loading: false
          });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load team',
          loading: false
        });
      }
    },

    createTeam: async (teamData: any) => {
      set({ error: null });

      try {
        const result = await teamService.createTeam(teamData);

        if (result.success && result.team) {
          set((state) => ({
            teams: [...state.teams, result.team!],
            selectedTeam: result.team
          }));

          get().refreshStats();
          return true;
        } else {
          set({ error: result.error || 'Failed to create team' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to create team' });
        return false;
      }
    },

    updateTeam: async (teamId: string, updates: any) => {
      set({ error: null });

      try {
        const result = await teamService.updateTeam(teamId, updates);

        if (result.success && result.team) {
          set((state) => ({
            teams: state.teams.map(t => t._id === teamId ? result.team! : t),
            selectedTeam: state.selectedTeam?._id === teamId ? result.team : state.selectedTeam
          }));

          get().refreshStats();
          return true;
        } else {
          set({ error: result.error || 'Failed to update team' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to update team' });
        return false;
      }
    },

    deleteTeam: async (teamId: string, permanent: boolean = false) => {
      set({ error: null });

      try {
        const result = await teamService.deleteTeam(teamId, permanent);

        if (result.success) {
          set((state) => ({
            teams: permanent
              ? state.teams.filter(t => t._id !== teamId)
              : state.teams.map(t => t._id === teamId ? { ...t, status: 'archived' as const } : t),
            selectedTeam: state.selectedTeam?._id === teamId ? null : state.selectedTeam
          }));

          get().refreshStats();
          return true;
        } else {
          set({ error: result.error || 'Failed to delete team' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to delete team' });
        return false;
      }
    },

    selectTeam: (team: Team | null) => {
      set({ selectedTeam: team });
    },

    // Member Operations
    addTeamMember: async (teamId: string, memberData: any) => {
      set({ error: null });

      try {
        const result = await teamService.addMember(teamId, memberData);

        if (result.success && result.team) {
          set((state) => ({
            teams: state.teams.map(t => t._id === teamId ? result.team! : t),
            selectedTeam: state.selectedTeam?._id === teamId ? result.team : state.selectedTeam
          }));

          get().refreshStats();
          return true;
        } else {
          set({ error: result.error || 'Failed to add member' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to add member' });
        return false;
      }
    },

    removeTeamMember: async (teamId: string, memberId: string) => {
      set({ error: null });

      try {
        const result = await teamService.removeMember(teamId, memberId);

        if (result.success && result.team) {
          set((state) => ({
            teams: state.teams.map(t => t._id === teamId ? result.team! : t),
            selectedTeam: state.selectedTeam?._id === teamId ? result.team : state.selectedTeam
          }));

          get().refreshStats();
          return true;
        } else {
          set({ error: result.error || 'Failed to remove member' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to remove member' });
        return false;
      }
    },

    updateMemberRole: async (teamId: string, memberId: string, role: TeamMember['role']) => {
      set({ error: null });

      try {
        const result = await teamService.updateMemberRole(teamId, memberId, role);

        if (result.success && result.team) {
          set((state) => ({
            teams: state.teams.map(t => t._id === teamId ? result.team! : t),
            selectedTeam: state.selectedTeam?._id === teamId ? result.team : state.selectedTeam
          }));

          return true;
        } else {
          set({ error: result.error || 'Failed to update member role' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to update member role' });
        return false;
      }
    },

    updateMemberPermissions: async (teamId: string, memberId: string, permissions: any) => {
      set({ error: null });

      try {
        const result = await teamService.updateMemberPermissions(teamId, memberId, permissions);

        if (result.success && result.team) {
          set((state) => ({
            teams: state.teams.map(t => t._id === teamId ? result.team! : t),
            selectedTeam: state.selectedTeam?._id === teamId ? result.team : state.selectedTeam
          }));

          return true;
        } else {
          set({ error: result.error || 'Failed to update permissions' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to update permissions' });
        return false;
      }
    },

    setMemberAvailability: async (teamId: string, memberId: string, availabilityData: any) => {
      set({ error: null });

      try {
        const result = await teamService.setMemberAvailability(teamId, memberId, availabilityData);

        if (result.success && result.team) {
          set((state) => ({
            teams: state.teams.map(t => t._id === teamId ? result.team! : t),
            selectedTeam: state.selectedTeam?._id === teamId ? result.team : state.selectedTeam
          }));

          return true;
        } else {
          set({ error: result.error || 'Failed to set availability' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to set availability' });
        return false;
      }
    },

    // Workload & Metrics
    loadTeamWorkload: async (teamId: string) => {
      try {
        const result = await teamService.getTeamWorkload(teamId);

        if (result.success) {
          // Update team with workload data
          set((state) => ({
            teams: state.teams.map(t =>
              t._id === teamId && result.workload
                ? { ...t, workload: result.workload }
                : t
            ),
            selectedTeam: state.selectedTeam?._id === teamId && result.workload
              ? { ...state.selectedTeam, workload: result.workload }
              : state.selectedTeam
          }));
        }
      } catch (error) {
        console.error('Failed to load team workload:', error);
      }
    },

    updateTeamWorkload: async (teamId: string, workloadData: any) => {
      set({ error: null });

      try {
        const result = await teamService.updateWorkload(teamId, workloadData);

        if (result.success && result.workload) {
          set((state) => ({
            teams: state.teams.map(t =>
              t._id === teamId ? { ...t, workload: result.workload! } : t
            ),
            selectedTeam: state.selectedTeam?._id === teamId
              ? { ...state.selectedTeam, workload: result.workload! }
              : state.selectedTeam
          }));

          get().refreshStats();
          return true;
        } else {
          set({ error: result.error || 'Failed to update workload' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to update workload' });
        return false;
      }
    },

    loadTeamMetrics: async (teamId: string) => {
      try {
        const result = await teamService.getTeamMetrics(teamId);

        if (result.success && result.metrics) {
          set((state) => ({
            teams: state.teams.map(t =>
              t._id === teamId ? { ...t, metrics: result.metrics! } : t
            ),
            selectedTeam: state.selectedTeam?._id === teamId
              ? { ...state.selectedTeam, metrics: result.metrics! }
              : state.selectedTeam
          }));
        }
      } catch (error) {
        console.error('Failed to load team metrics:', error);
      }
    },

    calculateTeamMetrics: async (teamId: string) => {
      set({ error: null });

      try {
        const result = await teamService.calculateMetrics(teamId);

        if (result.success && result.metrics) {
          set((state) => ({
            teams: state.teams.map(t =>
              t._id === teamId ? { ...t, metrics: result.metrics! } : t
            ),
            selectedTeam: state.selectedTeam?._id === teamId
              ? { ...state.selectedTeam, metrics: result.metrics! }
              : state.selectedTeam
          }));

          return true;
        } else {
          set({ error: result.error || 'Failed to calculate metrics' });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to calculate metrics' });
        return false;
      }
    },

    // Utility
    clearError: () => {
      set({ error: null });
    },

    refreshStats: () => {
      const { teams } = get();

      set({
        totalTeams: teams.length,
        totalMembers: teams.reduce((sum, team) => sum + team.members.length, 0),
        activeTeams: teams.filter(t => t.status === 'active').length,
        totalAssignments: teams.reduce((sum, team) => sum + team.workload.currentAssignments, 0),
      });
    },
  }))
);

// Auto-refresh stats when teams change
useTeamManagementStore.subscribe(
  (state) => state.teams,
  () => {
    useTeamManagementStore.getState().refreshStats();
  }
);

export default useTeamManagementStore;
