/**
 * Navigation Store
 *
 * Manages pinned items and recent navigation history.
 * Persists to localStorage for cross-session persistence.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface PinnedItem {
  id: string;
  label: string;
  icon: string;
  pinnedAt: number;
}

export interface RecentItem {
  id: string;
  label: string;
  icon: string;
  visitedAt: number;
}

interface NavigationStore {
  // State
  pinnedItems: PinnedItem[];
  recentItems: RecentItem[];
  maxPinnedItems: number;
  maxRecentItems: number;

  // Pinned Actions
  pinItem: (item: { id: string; label: string; icon: string }) => void;
  unpinItem: (itemId: string) => void;
  isPinned: (itemId: string) => boolean;
  reorderPinnedItems: (fromIndex: number, toIndex: number) => void;

  // Recent Actions
  addToRecent: (item: { id: string; label: string; icon: string }) => void;
  clearRecent: () => void;

  // Utility
  clearAll: () => void;
}

export const useNavigationStore = create<NavigationStore>()(
  persist(
    (set, get) => ({
      // Initial state
      pinnedItems: [],
      recentItems: [],
      maxPinnedItems: 5,
      maxRecentItems: 5,

      // Pin an item to quick access
      pinItem: (item) => {
        const { pinnedItems, maxPinnedItems, isPinned } = get();

        // Don't add if already pinned
        if (isPinned(item.id)) return;

        // Don't exceed max items
        if (pinnedItems.length >= maxPinnedItems) {
          console.warn(`Cannot pin more than ${maxPinnedItems} items`);
          return;
        }

        const newPinnedItem: PinnedItem = {
          ...item,
          pinnedAt: Date.now(),
        };

        set({
          pinnedItems: [...pinnedItems, newPinnedItem],
        });
      },

      // Remove item from pinned
      unpinItem: (itemId) => {
        const { pinnedItems } = get();
        set({
          pinnedItems: pinnedItems.filter((item) => item.id !== itemId),
        });
      },

      // Check if item is pinned
      isPinned: (itemId) => {
        const { pinnedItems } = get();
        return pinnedItems.some((item) => item.id === itemId);
      },

      // Reorder pinned items (for drag-and-drop)
      reorderPinnedItems: (fromIndex, toIndex) => {
        const { pinnedItems } = get();
        const newItems = [...pinnedItems];
        const [movedItem] = newItems.splice(fromIndex, 1);
        newItems.splice(toIndex, 0, movedItem);
        set({ pinnedItems: newItems });
      },

      // Add item to recent history
      addToRecent: (item) => {
        const { recentItems, maxRecentItems, pinnedItems } = get();

        // Don't add pinned items to recent (they're already quick access)
        if (pinnedItems.some((p) => p.id === item.id)) return;

        // Remove if already in recent (will re-add at top)
        const filteredRecent = recentItems.filter((r) => r.id !== item.id);

        const newRecentItem: RecentItem = {
          ...item,
          visitedAt: Date.now(),
        };

        // Add to front, limit to max items
        const updatedRecent = [newRecentItem, ...filteredRecent].slice(0, maxRecentItems);

        set({ recentItems: updatedRecent });
      },

      // Clear recent history
      clearRecent: () => {
        set({ recentItems: [] });
      },

      // Clear everything
      clearAll: () => {
        set({ pinnedItems: [], recentItems: [] });
      },
    }),
    {
      name: 'iverton-navigation',
      version: 1,
    }
  )
);
