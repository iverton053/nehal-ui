import React from 'react';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';

export type InlineErrorType = 'error' | 'warning' | 'info';

interface InlineErrorProps {
  /** The error message to display */
  message: string;
  /** The type of message */
  type?: InlineErrorType;
  /** Optional ID for form field association */
  id?: string;
  /** Additional class names */
  className?: string;
  /** Whether to show the icon */
  showIcon?: boolean;
}

/**
 * InlineError - A compact error message component for form fields
 *
 * Usage:
 * ```tsx
 * <input aria-describedby="email-error" />
 * {error && <InlineError id="email-error" message={error} />}
 * ```
 */
const InlineError: React.FC<InlineErrorProps> = ({
  message,
  type = 'error',
  id,
  className = '',
  showIcon = true,
}) => {
  const getStyles = () => {
    switch (type) {
      case 'warning':
        return {
          container: 'text-yellow-400 bg-yellow-500/10',
          icon: AlertTriangle,
        };
      case 'info':
        return {
          container: 'text-blue-400 bg-blue-500/10',
          icon: Info,
        };
      case 'error':
      default:
        return {
          container: 'text-red-400 bg-red-500/10',
          icon: AlertCircle,
        };
    }
  };

  const styles = getStyles();
  const Icon = styles.icon;

  return (
    <div
      id={id}
      role="alert"
      aria-live="polite"
      className={`
        flex items-start gap-2 mt-2 px-3 py-2 rounded-lg text-sm
        ${styles.container}
        ${className}
      `}
    >
      {showIcon && (
        <Icon
          className="w-4 h-4 flex-shrink-0 mt-0.5"
          aria-hidden="true"
        />
      )}
      <span>{message}</span>
    </div>
  );
};

export default InlineError;
