# UI Components

> Advanced UI primitives for the Iverton AI Dashboard

## Overview

This directory contains more advanced UI components that build upon the basic components in `/common/`. These components provide specialized functionality and enhanced user interactions.

## Components

| Component | Purpose | Usage |
|-----------|---------|-------|
| `Tabs.tsx` | Tab navigation | `<Tabs tabs={[...]} activeTab={...} />` |
| `KeyboardShortcutsHelp.tsx` | Shortcuts modal | `<KeyboardShortcutsHelp isOpen={...} />` |
| `CustomViewsSelector.tsx` | View selector dropdown | `<CustomViewsSelector views={...} />` |
| `ThemeCustomizer.tsx` | Theme customization panel | `<ThemeCustomizer />` |
| `SettingsManager.tsx` | Settings UI wrapper | `<SettingsManager />` |
| `SmartLoadingStates.tsx` | Intelligent loading | `<SmartLoadingStates status={...} />` |
| `EnhancedVisualHierarchy.tsx` | Visual hierarchy tools | Layout enhancement |

## Usage Examples

### Tabs

```tsx
import { Tabs } from '@/components/ui';

const tabs = [
  { id: 'overview', label: 'Overview', icon: <HomeIcon /> },
  { id: 'analytics', label: 'Analytics', icon: <ChartIcon /> },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
];

<Tabs
  tabs={tabs}
  activeTab={activeTab}
  onChange={setActiveTab}
  variant="pills"  // or "underline"
/>
```

### Keyboard Shortcuts Help

```tsx
import { KeyboardShortcutsHelp } from '@/components/ui';

const shortcuts = [
  { keys: ['Ctrl', 'K'], description: 'Open search' },
  { keys: ['Ctrl', 'S'], description: 'Save changes' },
  { keys: ['Esc'], description: 'Close modal' },
];

<KeyboardShortcutsHelp
  isOpen={showShortcuts}
  onClose={() => setShowShortcuts(false)}
  shortcuts={shortcuts}
/>
```

### Custom Views Selector

```tsx
import { CustomViewsSelector } from '@/components/ui';

const views = [
  { id: 'default', name: 'Default View' },
  { id: 'compact', name: 'Compact View' },
  { id: 'detailed', name: 'Detailed View' },
];

<CustomViewsSelector
  views={views}
  activeView={activeView}
  onViewChange={setActiveView}
  onCreateView={handleCreateView}
  onDeleteView={handleDeleteView}
/>
```

### Theme Customizer

```tsx
import { ThemeCustomizer } from '@/components/ui';

<ThemeCustomizer
  isOpen={showThemeCustomizer}
  onClose={() => setShowThemeCustomizer(false)}
  currentTheme={theme}
  onThemeChange={setTheme}
/>
```

### Smart Loading States

```tsx
import { SmartLoadingStates } from '@/components/ui';

<SmartLoadingStates
  status={dataStatus}  // 'loading' | 'error' | 'empty' | 'success'
  loadingComponent={<CustomLoader />}
  errorComponent={<CustomError />}
  emptyComponent={<CustomEmpty />}
>
  <DataDisplay data={data} />
</SmartLoadingStates>
```

## Component Props

### Tabs

```typescript
interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  badge?: string | number;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
  variant?: 'pills' | 'underline' | 'enclosed';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}
```

### KeyboardShortcutsHelp

```typescript
interface Shortcut {
  keys: string[];
  description: string;
  category?: string;
}

interface KeyboardShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
  shortcuts: Shortcut[];
  title?: string;
}
```

### CustomViewsSelector

```typescript
interface View {
  id: string;
  name: string;
  isDefault?: boolean;
  config?: Record<string, any>;
}

interface CustomViewsSelectorProps {
  views: View[];
  activeView: string;
  onViewChange: (viewId: string) => void;
  onCreateView?: (name: string) => void;
  onDeleteView?: (viewId: string) => void;
  onUpdateView?: (viewId: string, config: Record<string, any>) => void;
}
```

### ThemeCustomizer

```typescript
interface ThemeCustomizerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: Theme;
  onThemeChange: (theme: Theme) => void;
  presets?: ThemePreset[];
}

interface Theme {
  mode: 'dark' | 'light';
  primaryColor: string;
  accentColor: string;
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'full';
}
```

### SmartLoadingStates

```typescript
type DataStatus = 'loading' | 'error' | 'empty' | 'success';

interface SmartLoadingStatesProps {
  status: DataStatus;
  loadingComponent?: React.ReactNode;
  errorComponent?: React.ReactNode;
  emptyComponent?: React.ReactNode;
  children: React.ReactNode;
  minLoadingTime?: number;  // Prevent flash of loading
}
```

## Design Patterns

### Compound Components

Some UI components use compound component pattern:

```tsx
<Tabs>
  <Tabs.List>
    <Tabs.Tab id="1">Tab 1</Tabs.Tab>
    <Tabs.Tab id="2">Tab 2</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panels>
    <Tabs.Panel id="1">Content 1</Tabs.Panel>
    <Tabs.Panel id="2">Content 2</Tabs.Panel>
  </Tabs.Panels>
</Tabs>
```

### Controlled vs Uncontrolled

Components support both patterns:

```tsx
// Controlled
<Tabs activeTab={activeTab} onChange={setActiveTab} />

// Uncontrolled
<Tabs defaultTab="overview" />
```

## Styling

Components integrate with the design system:
- Consistent with glass morphism theme
- Support for dark/light modes
- Responsive by default
- Customizable via className props

## Related Files

- **Common Components**: `/components/common/` - Basic utility components
- **Styles**: `/styles/` - Theme CSS variables
- **Hooks**: `/hooks/` - Related hooks
