# Stores Directory

> Zustand state management for the Iverton AI Dashboard

## Overview

This directory contains all Zustand stores for global state management. Each store handles a specific domain of the application.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Component Layer                          │
│  Dashboard.tsx, CRMManager.tsx, etc.                       │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Zustand Stores                           │
│  useAppStore, useCrmStore, useEmailMarketingStore, etc.    │
│  - State                                                    │
│  - Actions                                                  │
│  - Computed values                                          │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    localStorage                             │
│  Automatic persistence via storage service                  │
└─────────────────────────────────────────────────────────────┘
```

## Store Map

### Core Application Stores

| Store | Purpose | Key State |
|-------|---------|-----------|
| `appStore.ts` | Global app state | sidebar, loading, errors, notifications |
| `userStore.ts` | User profile & preferences | user, preferences, metrics |
| `customAuthStore.ts` | Authentication | isAuthenticated, user, tokens |
| `notificationStore.ts` | Toast notifications | notifications queue |

### Feature Stores

| Store | Purpose | Related Feature |
|-------|---------|-----------------|
| `adCampaignStore.ts` | Ad campaign state | Ad Campaigns |
| `emailMarketingStore.ts` | Email campaigns | Email Marketing |
| `crmStore.ts` | CRM data | CRM |
| `comprehensiveClientStore.ts` | Multi-client management | Clients |
| `contentApprovalStore.ts` | Content approval | Content |
| `automationHubStore.ts` | Automation workflows | Automation |
| `financialStore.ts` | Financial data | Financial |
| `knowledgeBaseStore.ts` | Knowledge base | Knowledge Base |
| `landingPageBuilderStore.ts` | Landing pages | Landing Page Builder |
| `brandAssetsStore.ts` | Brand assets | Brand Assets |
| `socialMediaStore.ts` | Social media | Social Media |
| `settingsStore.ts` | User settings | Settings |

### Support Stores

| Store | Purpose |
|-------|---------|
| `historyStore.ts` | Action history tracking |
| `communicationStore.ts` | Internal communication |
| `fileManagerStore.ts` | File management |
| `notesStore.ts` | Notes |
| `overviewStore.ts` | Dashboard metrics |
| `predictiveAnalyticsStore.ts` | Predictive analytics |
| `clientPortalStore.ts` | Client portal |
| `agencyStore.ts` | Agency management |
| `teamManagementStore.ts` | Team data |
| `widgetStore.ts` | Widget config |
| `themeStore.ts` | Theme settings |
| `profitabilityStore.ts` | P&L tracking |
| `apiCostStore.ts` | API costs |
| `socialLeadStore.ts` | Social leads |

## Store Pattern

All stores follow this consistent pattern:

```typescript
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { storage, StorageKeys } from '@/services/storage';

interface MyStoreState {
  // State
  items: Item[];
  selectedId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setItems: (items: Item[]) => void;
  selectItem: (id: string) => void;
  addItem: (item: Item) => void;
  updateItem: (id: string, updates: Partial<Item>) => void;
  deleteItem: (id: string) => void;

  // Persistence
  loadFromStorage: () => void;
  saveToStorage: () => void;

  // Computed (optional)
  getSelectedItem: () => Item | undefined;
}

export const useMyStore = create<MyStoreState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    items: [],
    selectedId: null,
    isLoading: false,
    error: null,

    // Actions
    setItems: (items) => {
      set({ items });
      get().saveToStorage();
    },

    selectItem: (id) => set({ selectedId: id }),

    addItem: (item) => {
      set((state) => ({ items: [...state.items, item] }));
      get().saveToStorage();
    },

    updateItem: (id, updates) => {
      set((state) => ({
        items: state.items.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        ),
      }));
      get().saveToStorage();
    },

    deleteItem: (id) => {
      set((state) => ({
        items: state.items.filter((item) => item.id !== id),
      }));
      get().saveToStorage();
    },

    // Persistence
    loadFromStorage: () => {
      const saved = storage.get(StorageKeys.MY_DATA);
      if (saved) {
        set({ items: saved });
      }
    },

    saveToStorage: () => {
      const { items } = get();
      storage.set(StorageKeys.MY_DATA, items);
    },

    // Computed
    getSelectedItem: () => {
      const { items, selectedId } = get();
      return items.find((item) => item.id === selectedId);
    },
  }))
);
```

## Usage in Components

```tsx
import { useMyStore } from '@/stores/myStore';

export const MyComponent = () => {
  // Select specific state
  const items = useMyStore((state) => state.items);
  const isLoading = useMyStore((state) => state.isLoading);

  // Get actions
  const { addItem, deleteItem } = useMyStore();

  // Or destructure everything (less optimal for re-renders)
  const { items, addItem, deleteItem } = useMyStore();

  return (/* ... */);
};
```

## Best Practices

### 1. Selective State Access
```tsx
// Good - only re-renders when items change
const items = useMyStore((state) => state.items);

// Avoid - re-renders on any state change
const { items, selectedId, isLoading } = useMyStore();
```

### 2. Actions Outside Render
```tsx
// Good - stable reference
const addItem = useMyStore((state) => state.addItem);

// Also good
const { addItem } = useMyStore.getState();
```

### 3. Persistence
All stores that need persistence should implement:
- `loadFromStorage()` - Called on app init
- `saveToStorage()` - Called after state changes

### 4. Cross-Store Communication
For stores that need to sync:
```typescript
// In comprehensiveClientStore.ts
setActiveClient: (client) => {
  set({ activeClient: client });
  // Sync to other stores
  useCrmStore.getState().setClient(client);
  useEmailMarketingStore.getState().setClient(client);
};
```

## Store Dependencies

```
appStore (core)
    │
    ├── userStore (auth)
    │
    └── comprehensiveClientStore (clients)
            │
            ├── crmStore
            ├── emailMarketingStore
            ├── adCampaignStore
            └── financialStore
```

## File Sizes

Large stores that may need refactoring in future:
- `emailMarketingStore.ts` - 44KB
- `contentApprovalStore.ts` - 44KB
- `brandAssetsStore.ts` - 44KB
- `comprehensiveClientStore.ts` - 37KB
- `predictiveAnalyticsStore.ts` - 30KB
- `landingPageBuilderStore.ts` - 29KB

## Related Files

- **Services**: `/services/*.ts` - API calls (stores call services)
- **Types**: `/types/*.ts` - Type definitions
- **Storage**: `/services/storage.ts` - localStorage service
- **Components**: `/components/` - UI consumers
