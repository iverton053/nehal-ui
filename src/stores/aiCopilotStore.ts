/**
 * AI Copilot Store
 *
 * Manages the state of the AI Copilot Panel including visibility,
 * insights, and chat history.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AIInsight {
  id: string;
  type: 'attention' | 'opportunity' | 'completed' | 'info';
  title: string;
  description: string;
  analysis?: string[];
  actions?: { label: string; action: string }[];
  timestamp: number;
  isRead: boolean;
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: number;
}

interface AICopilotState {
  // Panel state
  isPanelOpen: boolean;
  isMinimized: boolean;

  // Insights
  insights: AIInsight[];
  unreadInsightCount: number;

  // Chat
  chatHistory: ChatMessage[];
  isProcessing: boolean;

  // Actions
  togglePanel: () => void;
  openPanel: () => void;
  closePanel: () => void;
  setMinimized: (minimized: boolean) => void;

  // Insight actions
  addInsight: (insight: Omit<AIInsight, 'id' | 'timestamp' | 'isRead'>) => void;
  markInsightRead: (insightId: string) => void;
  markAllInsightsRead: () => void;
  dismissInsight: (insightId: string) => void;
  clearInsights: () => void;

  // Chat actions
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  setProcessing: (processing: boolean) => void;
  clearChatHistory: () => void;
}

export const useAICopilotStore = create<AICopilotState>()(
  persist(
    (set, get) => ({
      // Initial state
      isPanelOpen: false,
      isMinimized: false,
      insights: [],
      unreadInsightCount: 0,
      chatHistory: [],
      isProcessing: false,

      // Panel actions
      togglePanel: () => set((state) => ({ isPanelOpen: !state.isPanelOpen })),
      openPanel: () => set({ isPanelOpen: true }),
      closePanel: () => set({ isPanelOpen: false }),
      setMinimized: (minimized) => set({ isMinimized: minimized }),

      // Insight actions
      addInsight: (insight) => {
        const newInsight: AIInsight = {
          ...insight,
          id: `insight-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
          isRead: false,
        };
        set((state) => ({
          insights: [newInsight, ...state.insights].slice(0, 20), // Keep last 20
          unreadInsightCount: state.unreadInsightCount + 1,
        }));
      },

      markInsightRead: (insightId) => {
        set((state) => {
          const insight = state.insights.find((i) => i.id === insightId);
          if (!insight || insight.isRead) return state;

          return {
            insights: state.insights.map((i) =>
              i.id === insightId ? { ...i, isRead: true } : i
            ),
            unreadInsightCount: Math.max(0, state.unreadInsightCount - 1),
          };
        });
      },

      markAllInsightsRead: () => {
        set((state) => ({
          insights: state.insights.map((i) => ({ ...i, isRead: true })),
          unreadInsightCount: 0,
        }));
      },

      dismissInsight: (insightId) => {
        set((state) => {
          const insight = state.insights.find((i) => i.id === insightId);
          const wasUnread = insight && !insight.isRead;

          return {
            insights: state.insights.filter((i) => i.id !== insightId),
            unreadInsightCount: wasUnread
              ? Math.max(0, state.unreadInsightCount - 1)
              : state.unreadInsightCount,
          };
        });
      },

      clearInsights: () => set({ insights: [], unreadInsightCount: 0 }),

      // Chat actions
      addMessage: (message) => {
        const newMessage: ChatMessage = {
          ...message,
          id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
        };
        set((state) => ({
          chatHistory: [...state.chatHistory, newMessage].slice(-50), // Keep last 50
        }));
      },

      setProcessing: (processing) => set({ isProcessing: processing }),

      clearChatHistory: () => set({ chatHistory: [] }),
    }),
    {
      name: 'iverton-ai-copilot',
      version: 1,
      partialize: (state) => ({
        isPanelOpen: state.isPanelOpen,
        isMinimized: state.isMinimized,
        chatHistory: state.chatHistory,
        // Don't persist insights - they should be fetched fresh
      }),
    }
  )
);
