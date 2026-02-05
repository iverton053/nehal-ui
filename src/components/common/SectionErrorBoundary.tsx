import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, ArrowLeft, Bug, Wifi, Shield, Server } from 'lucide-react';

type ErrorCategory = 'network' | 'auth' | 'rendering' | 'data' | 'unknown';

interface SectionErrorFallbackProps {
  sectionName: string;
  sectionIcon?: ReactNode;
  error: Error | null;
  errorCategory: ErrorCategory;
  onRetry: () => void;
  onNavigateBack?: () => void;
  compact?: boolean;
}

const SectionErrorFallback: React.FC<SectionErrorFallbackProps> = ({
  sectionName,
  sectionIcon,
  error,
  errorCategory,
  onRetry,
  onNavigateBack,
  compact = false
}) => {
  const getCategoryInfo = () => {
    switch (errorCategory) {
      case 'network':
        return {
          icon: <Wifi className="w-8 h-8 text-yellow-400" />,
          title: 'Connection Issue',
          message: `Unable to load ${sectionName}. Please check your connection and try again.`,
          suggestion: 'This may be a temporary network issue.'
        };
      case 'auth':
        return {
          icon: <Shield className="w-8 h-8 text-orange-400" />,
          title: 'Access Error',
          message: `Unable to access ${sectionName}. Your session may have expired.`,
          suggestion: 'Try refreshing the page or logging in again.'
        };
      case 'data':
        return {
          icon: <Server className="w-8 h-8 text-blue-400" />,
          title: 'Data Loading Error',
          message: `Failed to load data for ${sectionName}.`,
          suggestion: 'The data may be temporarily unavailable.'
        };
      case 'rendering':
        return {
          icon: <Bug className="w-8 h-8 text-red-400" />,
          title: 'Display Error',
          message: `${sectionName} couldn't be displayed properly.`,
          suggestion: 'Our team has been notified of this issue.'
        };
      default:
        return {
          icon: <AlertTriangle className="w-8 h-8 text-red-400" />,
          title: 'Something Went Wrong',
          message: `An error occurred in ${sectionName}.`,
          suggestion: 'Please try again or contact support if the issue persists.'
        };
    }
  };

  const { icon, title, message, suggestion } = getCategoryInfo();
  const isDev = import.meta.env.DEV;

  if (compact) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-4">
        <div className="flex items-center gap-3">
          {icon}
          <div className="flex-1 min-w-0">
            <h4 className="text-white font-medium text-sm">{title}</h4>
            <p className="text-gray-400 text-xs truncate">{message}</p>
          </div>
          <button
            onClick={onRetry}
            className="flex items-center gap-1 px-3 py-1.5 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors text-sm"
          >
            <RefreshCcw className="w-3 h-3" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 max-w-lg mx-auto my-8">
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <div className="p-4 bg-gray-900/50 rounded-full">
            {sectionIcon || icon}
          </div>
        </div>

        <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
        <p className="text-gray-400 mb-2">{message}</p>
        <p className="text-gray-500 text-sm mb-6">{suggestion}</p>

        {isDev && error && (
          <div className="mb-6 p-3 bg-red-900/20 border border-red-500/30 rounded-lg text-left">
            <p className="text-xs text-red-400 font-mono break-all">
              {error.message}
            </p>
            {error.stack && (
              <details className="mt-2">
                <summary className="text-xs text-red-500 cursor-pointer">Stack trace</summary>
                <pre className="mt-2 text-xs text-red-400/70 overflow-auto max-h-32">
                  {error.stack}
                </pre>
              </details>
            )}
          </div>
        )}

        <div className="flex justify-center gap-3">
          <button
            onClick={onRetry}
            className="flex items-center gap-2 px-5 py-2.5 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors font-medium"
          >
            <RefreshCcw className="w-4 h-4" />
            Try Again
          </button>
          {onNavigateBack && (
            <button
              onClick={onNavigateBack}
              className="flex items-center gap-2 px-5 py-2.5 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface SectionErrorBoundaryProps {
  children: ReactNode;
  sectionName: string;
  sectionIcon?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo, sectionName: string) => void;
  onNavigateBack?: () => void;
  compact?: boolean;
  fallback?: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorCategory: ErrorCategory;
}

class SectionErrorBoundary extends Component<SectionErrorBoundaryProps, SectionErrorBoundaryState> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCategory: 'unknown'
    };
  }

  static getDerivedStateFromError(error: Error): Partial<SectionErrorBoundaryState> {
    const errorCategory = SectionErrorBoundary.categorizeError(error);
    return {
      hasError: true,
      error,
      errorCategory
    };
  }

  static categorizeError(error: Error): ErrorCategory {
    const message = error.message.toLowerCase();
    const name = error.name.toLowerCase();

    // Network errors
    if (
      message.includes('network') ||
      message.includes('fetch') ||
      message.includes('timeout') ||
      message.includes('connection') ||
      name.includes('networkerror') ||
      message.includes('failed to fetch')
    ) {
      return 'network';
    }

    // Auth errors
    if (
      message.includes('unauthorized') ||
      message.includes('forbidden') ||
      message.includes('401') ||
      message.includes('403') ||
      message.includes('authentication') ||
      message.includes('session')
    ) {
      return 'auth';
    }

    // Data errors
    if (
      message.includes('undefined is not') ||
      message.includes('cannot read property') ||
      message.includes('null') ||
      message.includes('json') ||
      message.includes('parse')
    ) {
      return 'data';
    }

    // Rendering errors (React-specific)
    if (
      message.includes('render') ||
      message.includes('component') ||
      message.includes('hook') ||
      message.includes('state') ||
      message.includes('props')
    ) {
      return 'rendering';
    }

    return 'unknown';
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { sectionName, onError } = this.props;

    // Log in development
    if (import.meta.env.DEV) {
      console.group(`🚨 Error in ${sectionName}`);
      console.error('Error:', error);
      console.error('Component Stack:', errorInfo.componentStack);
      console.groupEnd();
    }

    this.setState({ errorInfo });

    // Call optional error handler
    if (onError) {
      onError(error, errorInfo, sectionName);
    }

    // Production error reporting placeholder
    // TODO: Integrate with error tracking service (Sentry, etc.)
    // Example:
    // if (import.meta.env.PROD) {
    //   Sentry.captureException(error, {
    //     tags: { section: sectionName },
    //     extra: { componentStack: errorInfo.componentStack }
    //   });
    // }
  }

  resetErrorBoundary = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorCategory: 'unknown'
    });
  };

  render() {
    const { hasError, error, errorCategory } = this.state;
    const { children, sectionName, sectionIcon, onNavigateBack, compact, fallback } = this.props;

    if (hasError) {
      if (fallback) {
        return fallback;
      }

      return (
        <SectionErrorFallback
          sectionName={sectionName}
          sectionIcon={sectionIcon}
          error={error}
          errorCategory={errorCategory}
          onRetry={this.resetErrorBoundary}
          onNavigateBack={onNavigateBack}
          compact={compact}
        />
      );
    }

    return children;
  }
}

export { SectionErrorFallback };
export default SectionErrorBoundary;
