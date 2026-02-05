/**
 * Common Components Index
 *
 * This file exports all reusable components from the common folder
 * for easier imports throughout the application.
 */

// Error Handling
export { default as ErrorBoundary } from './ErrorBoundary';
export { default as SectionErrorBoundary } from './SectionErrorBoundary';
export { default as DashboardErrorBoundary } from './DashboardErrorBoundary';
export { default as WidgetErrorBoundary } from './WidgetErrorBoundary';
export { default as ErrorDisplay } from './ErrorDisplay';
export type { ErrorCategory } from './ErrorDisplay';
export { default as InlineError } from './InlineError';
export type { InlineErrorType } from './InlineError';

// Loading States
export { default as LoadingSpinner } from './LoadingSpinner';
export { default as SkeletonLoader } from './SkeletonLoader';

// Toast Notifications
export { default as Toast } from './Toast';
export { default as ToastContainer } from './ToastContainer';

// Navigation & Accessibility
export { default as Breadcrumbs } from './Breadcrumbs';
export { default as SkipLink } from './SkipLink';

// Modals & Overlays
export { default as AccessibleModal } from './AccessibleModal';
export { default as Tooltip } from './Tooltip';

// UI Components
export { default as EmptyState } from './EmptyState';
export { default as SelectClientEmptyState } from './SelectClientEmptyState';
export { default as RippleButton } from './RippleButton';
export { default as SortableTable } from './SortableTable';
export { default as UniversalSearch } from './UniversalSearch';
