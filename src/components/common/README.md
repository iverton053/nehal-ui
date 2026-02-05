# Common Components

> Shared utility components used across the Iverton AI Dashboard

## Overview

This directory contains reusable utility components that are used throughout the application. These are foundational components that handle common patterns like loading states, errors, and feedback.

## Components

### Loading & Feedback

| Component | Purpose | Usage |
|-----------|---------|-------|
| `LoadingSpinner.tsx` | Loading indicator | `<LoadingSpinner />` or `<LoadingSpinner fullScreen />` |
| `SkeletonLoader.tsx` | Base skeleton | `<SkeletonLoader className="h-20 w-full" />` |
| `SkeletonCard.tsx` | Card skeleton | `<SkeletonCard />` |
| `SkeletonTable.tsx` | Table skeleton | `<SkeletonTable rows={5} />` |
| `SkeletonStats.tsx` | Stats skeleton | `<SkeletonStats />` |
| `SkeletonChart.tsx` | Chart skeleton | `<SkeletonChart />` |

### Error Handling

| Component | Purpose | Usage |
|-----------|---------|-------|
| `ErrorDisplay.tsx` | Error messages | `<ErrorDisplay error={error} />` |
| `ErrorBoundary.tsx` | Global error boundary | Wrap app root |
| `SectionErrorBoundary.tsx` | Section-level boundary | Wrap dashboard sections |
| `DashboardErrorBoundary.tsx` | Dashboard boundary | Wrap dashboard content |
| `WidgetErrorBoundary.tsx` | Widget boundary | Wrap individual widgets |

### Notifications

| Component | Purpose | Usage |
|-----------|---------|-------|
| `Toast.tsx` | Single toast message | Used by ToastContainer |
| `ToastContainer.tsx` | Toast container | Place in app root |

### Navigation & Layout

| Component | Purpose | Usage |
|-----------|---------|-------|
| `Breadcrumbs.tsx` | Breadcrumb navigation | `<Breadcrumbs items={[...]} />` |
| `SkipLink.tsx` | Skip to content (a11y) | Place at top of page |

### Data Display

| Component | Purpose | Usage |
|-----------|---------|-------|
| `EmptyState.tsx` | Empty data state | `<EmptyState message="No data" />` |
| `SortableTable.tsx` | Sortable data table | `<SortableTable columns={...} data={...} />` |
| `UniversalSearch.tsx` | Global search | `<UniversalSearch onSearch={...} />` |

### Interactive

| Component | Purpose | Usage |
|-----------|---------|-------|
| `RippleButton.tsx` | Button with ripple effect | `<RippleButton onClick={...}>Click</RippleButton>` |
| `Tooltip.tsx` | Tooltip component | `<Tooltip content="Hint">Hover me</Tooltip>` |
| `AccessibleModal.tsx` | Accessible modal | `<AccessibleModal isOpen={...} onClose={...}>...</AccessibleModal>` |

## Usage Examples

### Loading Spinner

```tsx
import { LoadingSpinner } from '@/components/common';

// Inline loading
if (loading) return <LoadingSpinner />;

// Full screen loading
if (loading) return <LoadingSpinner fullScreen />;

// With custom size
<LoadingSpinner size="lg" />
```

### Error Boundary

```tsx
import { SectionErrorBoundary } from '@/components/common';

<SectionErrorBoundary sectionName="CRM">
  <Suspense fallback={<LoadingSpinner />}>
    <CRMManager />
  </Suspense>
</SectionErrorBoundary>
```

### Skeleton Loaders

```tsx
import { SkeletonCard, SkeletonTable } from '@/components/common';

// Loading state for cards
if (loading) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

// Loading state for table
if (loading) {
  return <SkeletonTable rows={10} columns={5} />;
}
```

### Empty State

```tsx
import { EmptyState } from '@/components/common';

if (contacts.length === 0) {
  return (
    <EmptyState
      icon={<UsersIcon />}
      title="No contacts yet"
      message="Add your first contact to get started"
      action={<Button onClick={addContact}>Add Contact</Button>}
    />
  );
}
```

### Sortable Table

```tsx
import { SortableTable } from '@/components/common';

<SortableTable
  columns={[
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
  ]}
  data={contacts}
  onSort={(key, direction) => handleSort(key, direction)}
  renderRow={(contact) => (
    <tr key={contact.id}>
      <td>{contact.name}</td>
      <td>{contact.email}</td>
      <td>{contact.status}</td>
    </tr>
  )}
/>
```

### Accessible Modal

```tsx
import { AccessibleModal } from '@/components/common';

<AccessibleModal
  isOpen={isModalOpen}
  onClose={() => setModalOpen(false)}
  title="Edit Contact"
  size="lg"
>
  <ContactForm contact={selectedContact} onSave={handleSave} />
</AccessibleModal>
```

## Component Props

### LoadingSpinner

```typescript
interface LoadingSpinnerProps {
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}
```

### ErrorDisplay

```typescript
interface ErrorDisplayProps {
  error: Error | string;
  retry?: () => void;
  showDetails?: boolean;
}
```

### EmptyState

```typescript
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  message?: string;
  action?: React.ReactNode;
}
```

### SortableTable

```typescript
interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
}

interface SortableTableProps<T> {
  columns: Column[];
  data: T[];
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  renderRow: (item: T) => React.ReactNode;
  emptyMessage?: string;
}
```

## Styling

All components use Tailwind CSS with the application's design system:
- Glass morphism effects (`glass-effect`)
- Purple/indigo color scheme
- Dark mode by default
- Responsive design

## Accessibility

Components follow accessibility best practices:
- `AccessibleModal` - Focus trapping, ARIA labels
- `SkipLink` - Skip navigation link
- `SortableTable` - Proper table semantics
- All interactive elements have focus states

## Related Files

- **UI Components**: `/components/ui/` - More UI primitives
- **Styles**: `/styles/` - Global styles
- **Types**: `/types/` - Component prop types
