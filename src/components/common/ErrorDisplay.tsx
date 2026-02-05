import React from 'react';
import { AlertTriangle, XCircle, RefreshCcw, Home, Wifi, Server, Lock, Clock } from 'lucide-react';

// Error categories for better user feedback
export type ErrorCategory =
  | 'network'
  | 'server'
  | 'auth'
  | 'validation'
  | 'timeout'
  | 'notFound'
  | 'unknown';

interface ErrorDisplayProps {
  title?: string;
  message?: string;
  error?: Error | string;
  type?: 'error' | 'warning' | 'notFound';
  /** Specific error category for better messaging */
  category?: ErrorCategory;
  /** Suggested action to take */
  suggestion?: string;
  /** Error code if available */
  errorCode?: string | number;
  onRetry?: () => void;
  showHomeButton?: boolean;
  fullScreen?: boolean;
  className?: string;
}

/**
 * Attempts to categorize an error based on its properties
 */
const categorizeError = (error: Error | string | undefined): ErrorCategory => {
  if (!error) return 'unknown';

  const errorMessage =
    typeof error === 'string' ? error.toLowerCase() : error.message?.toLowerCase() || '';

  if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('offline')) {
    return 'network';
  }
  if (errorMessage.includes('500') || errorMessage.includes('server')) {
    return 'server';
  }
  if (errorMessage.includes('401') || errorMessage.includes('403') || errorMessage.includes('unauthorized') || errorMessage.includes('forbidden')) {
    return 'auth';
  }
  if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
    return 'timeout';
  }
  if (errorMessage.includes('404') || errorMessage.includes('not found')) {
    return 'notFound';
  }
  if (errorMessage.includes('validation') || errorMessage.includes('invalid')) {
    return 'validation';
  }

  return 'unknown';
};

/**
 * Get user-friendly message based on error category
 */
const getCategoryMessage = (category: ErrorCategory): { title: string; message: string; suggestion: string } => {
  switch (category) {
    case 'network':
      return {
        title: 'Connection Problem',
        message: 'Unable to connect to the server. Please check your internet connection.',
        suggestion: 'Try refreshing the page or check if you are connected to the internet.',
      };
    case 'server':
      return {
        title: 'Server Error',
        message: 'Our servers are experiencing issues. This is not your fault.',
        suggestion: 'Please wait a moment and try again. If the problem persists, contact support.',
      };
    case 'auth':
      return {
        title: 'Authentication Required',
        message: 'You need to be logged in to access this resource.',
        suggestion: 'Please log in again or check your permissions.',
      };
    case 'timeout':
      return {
        title: 'Request Timed Out',
        message: 'The server took too long to respond.',
        suggestion: 'Please try again. If the problem continues, the service may be under heavy load.',
      };
    case 'notFound':
      return {
        title: 'Not Found',
        message: 'The requested resource could not be found.',
        suggestion: 'Check the URL or navigate back to a valid page.',
      };
    case 'validation':
      return {
        title: 'Invalid Data',
        message: 'The submitted data is not valid.',
        suggestion: 'Please check your input and try again.',
      };
    default:
      return {
        title: 'Something Went Wrong',
        message: 'An unexpected error occurred.',
        suggestion: 'Please try again or contact support if the problem persists.',
      };
  }
};

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  title,
  message,
  error,
  type = 'error',
  category,
  suggestion,
  errorCode,
  onRetry,
  showHomeButton = false,
  fullScreen = false,
  className = ''
}) => {
  const handleGoHome = () => {
    window.location.href = '/';
  };

  // Determine the error category if not explicitly provided
  const errorCategory = category || categorizeError(error);
  const categoryDefaults = getCategoryMessage(errorCategory);

  const getIcon = () => {
    // First check error category for specific icons
    switch (errorCategory) {
      case 'network':
        return <Wifi className="w-16 h-16 text-orange-500" aria-hidden="true" />;
      case 'server':
        return <Server className="w-16 h-16 text-red-500" aria-hidden="true" />;
      case 'auth':
        return <Lock className="w-16 h-16 text-yellow-500" aria-hidden="true" />;
      case 'timeout':
        return <Clock className="w-16 h-16 text-orange-500" aria-hidden="true" />;
    }

    // Fallback to type-based icons
    switch (type) {
      case 'warning':
        return <AlertTriangle className="w-16 h-16 text-yellow-500" aria-hidden="true" />;
      case 'notFound':
        return <XCircle className="w-16 h-16 text-gray-500" aria-hidden="true" />;
      case 'error':
      default:
        return <XCircle className="w-16 h-16 text-red-500" aria-hidden="true" />;
    }
  };

  // Use category-based defaults if no custom values provided
  const displayTitle = title || categoryDefaults.title;
  const displayMessage = message || categoryDefaults.message;
  const displaySuggestion = suggestion || categoryDefaults.suggestion;
  const errorDetails = error instanceof Error ? error.message : error;

  const content = (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 ${className}`}
      role="alert"
      aria-live="assertive"
    >
      <div className="mb-6">
        {getIcon()}
      </div>

      <h2 className="text-2xl font-bold text-white mb-3">
        {displayTitle}
      </h2>

      <p className="text-gray-300 text-lg mb-3 max-w-md">
        {displayMessage}
      </p>

      {/* Suggestion for user action */}
      {displaySuggestion && (
        <p className="text-purple-300 text-sm mb-4 max-w-md">
          {displaySuggestion}
        </p>
      )}

      {/* Error details with code */}
      {(errorDetails || errorCode) && (
        <div className="mb-6 p-4 bg-red-900/20 border border-red-500/30 rounded-lg max-w-lg">
          {errorCode && (
            <p className="text-xs text-red-300 mb-2">
              Error Code: <span className="font-mono font-bold">{errorCode}</span>
            </p>
          )}
          {errorDetails && (
            <p className="text-sm text-red-400 font-mono break-words">
              {errorDetails}
            </p>
          )}
        </div>
      )}

      <div className="flex gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="flex items-center gap-2 px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-400 focus:ring-offset-2 focus:ring-offset-gray-900"
            aria-label="Retry the failed action"
          >
            <RefreshCcw className="w-4 h-4" aria-hidden="true" />
            Try Again
          </button>
        )}

        {showHomeButton && (
          <button
            onClick={handleGoHome}
            className="flex items-center gap-2 px-6 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 focus:ring-offset-gray-900"
            aria-label="Navigate to home page"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Go Home
          </button>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-gray-900 flex items-center justify-center z-50">
        {content}
      </div>
    );
  }

  return (
    <div className="glass-effect rounded-lg">
      {content}
    </div>
  );
};

export default ErrorDisplay;
