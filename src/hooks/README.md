# Hooks Directory

> Custom React hooks for the Iverton AI Dashboard

## Overview

This directory contains reusable React hooks that encapsulate common logic patterns used across the application.

## Hook Categories

### Data Fetching Hooks

| Hook | Purpose | Returns |
|------|---------|---------|
| `useApiData.ts` | Generic API data fetching with retry | `{ data, loading, error, refetch }` |
| `useEnhancedData.ts` | Advanced fetching with caching | `{ data, loading, error, refetch, invalidate }` |
| `useDocuments.ts` | Document fetching | `{ documents, loading, upload, delete }` |

### Real-Time Hooks

| Hook | Purpose | Returns |
|------|---------|---------|
| `useRealTimeMessages.ts` | WebSocket messaging | `{ messages, send, isConnected }` |
| `useRealTimeNotifications.ts` | Live notifications | `{ notifications, markRead }` |
| `useWebhooks.ts` | Webhook management | `{ webhooks, create, delete, test }` |

### Notification Hooks

| Hook | Purpose | Returns |
|------|---------|---------|
| `useNotifications.ts` | Notification handling | `{ notifications, add, remove, clear }` |
| `useAppNotifications.ts` | App notification system | `{ notify, notifySuccess, notifyError }` |
| `useToast.ts` | Toast notifications | `{ toast, success, error, warning }` |

### Analytics Hooks

| Hook | Purpose | Returns |
|------|---------|---------|
| `useAnalytics.tsx` | Analytics tracking | `{ track, page, identify }` |

### Utility Hooks

| Hook | Purpose | Returns |
|------|---------|---------|
| `useDebounce.ts` | Debounce values | Debounced value |
| `useLocalStorage.ts` | localStorage sync | `[value, setValue]` |
| `useMediaQuery.ts` | Responsive queries | `boolean` |
| `useKeyboardShortcuts.ts` | Keyboard shortcuts | Register/unregister |

## Hook Patterns

### useApiData - Primary Data Fetching

```typescript
import { useState, useEffect, useCallback } from 'react';

interface UseApiDataOptions {
  retryCount?: number;
  retryDelay?: number;
  enabled?: boolean;
}

interface UseApiDataResult<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useApiData<T>(
  apiFn: () => Promise<T>,
  deps: any[] = [],
  options: UseApiDataOptions = {}
): UseApiDataResult<T> {
  const { retryCount = 3, retryDelay = 1000, enabled = true } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    if (!enabled) return;

    let lastError: Error | null = null;

    for (let i = 0; i <= retryCount; i++) {
      try {
        setLoading(true);
        setError(null);
        const result = await apiFn();
        setData(result);
        return;
      } catch (err) {
        lastError = err as Error;
        if (i < retryCount) {
          await new Promise((r) => setTimeout(r, retryDelay * (i + 1)));
        }
      }
    }

    setError(lastError);
    setLoading(false);
  }, [apiFn, retryCount, retryDelay, enabled]);

  useEffect(() => {
    fetchData();
  }, [...deps, fetchData]);

  return { data, loading, error, refetch: fetchData };
}
```

### Usage Examples

```tsx
// Basic usage
const { data: contacts, loading, error } = useApiData(
  () => crmService.getContacts(),
  []
);

// With dependencies
const { data: contact } = useApiData(
  () => crmService.getContactById(contactId),
  [contactId]
);

// With options
const { data, refetch } = useApiData(
  () => analyticsService.getMetrics(dateRange),
  [dateRange],
  { retryCount: 2, enabled: !!dateRange }
);

// Conditional fetching
const { data: details } = useApiData(
  () => crmService.getContactDetails(id),
  [id],
  { enabled: !!id }
);
```

### useDebounce

```typescript
import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// Usage
const [searchTerm, setSearchTerm] = useState('');
const debouncedSearch = useDebounce(searchTerm, 300);

useEffect(() => {
  if (debouncedSearch) {
    searchContacts(debouncedSearch);
  }
}, [debouncedSearch]);
```

### useLocalStorage

```typescript
import { useState, useEffect } from 'react';

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (value: T) => {
    try {
      setStoredValue(value);
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  return [storedValue, setValue];
}

// Usage
const [theme, setTheme] = useLocalStorage('theme', 'dark');
```

### useMediaQuery

```typescript
import { useState, useEffect } from 'react';

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);
    media.addEventListener('change', listener);

    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
}

// Usage
const isMobile = useMediaQuery('(max-width: 768px)');
const isTablet = useMediaQuery('(min-width: 769px) and (max-width: 1024px)');
const isDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
```

### useKeyboardShortcuts

```typescript
import { useEffect, useCallback } from 'react';

type ShortcutHandler = () => void;
type Shortcuts = Record<string, ShortcutHandler>;

export function useKeyboardShortcuts(shortcuts: Shortcuts) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const key = [
        event.ctrlKey && 'ctrl',
        event.shiftKey && 'shift',
        event.altKey && 'alt',
        event.key.toLowerCase(),
      ]
        .filter(Boolean)
        .join('+');

      const handler = shortcuts[key];
      if (handler) {
        event.preventDefault();
        handler();
      }
    },
    [shortcuts]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

// Usage
useKeyboardShortcuts({
  'ctrl+k': () => openSearch(),
  'ctrl+s': () => saveDocument(),
  'escape': () => closeModal(),
});
```

## Best Practices

1. **Prefix with `use`** - All hooks must start with `use`
2. **Return consistent shapes** - Use objects for multiple return values
3. **Handle cleanup** - Clean up subscriptions, timers, listeners
4. **Memoize callbacks** - Use `useCallback` for stable references
5. **Add TypeScript types** - Full typing for parameters and returns
6. **Document dependencies** - Clear about what triggers re-runs

## Related Files

- **Services**: `/services/*.ts` - API calls used by hooks
- **Stores**: `/stores/*.ts` - State accessed by hooks
- **Types**: `/types/*.ts` - Type definitions
- **Components**: `/components/` - Hook consumers
