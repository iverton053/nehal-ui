import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, ChevronDown, ChevronUp, Home } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
  componentName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

class FinancialErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Financial component error:', error, errorInfo);
    this.setState({ errorInfo });

    // Report error to monitoring service (if configured)
    // reportError(error, errorInfo);
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
    this.props.onReset?.();
  };

  private toggleDetails = () => {
    this.setState(prev => ({ showDetails: !prev.showDetails }));
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-8 text-center"
        >
          <div className="max-w-md mx-auto">
            {/* Error Icon */}
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>

            {/* Error Message */}
            <h2 className="text-xl font-bold text-white mb-2">
              Something went wrong
            </h2>
            <p className="text-gray-400 mb-6">
              {this.props.componentName
                ? `An error occurred in the ${this.props.componentName} component.`
                : 'An error occurred while loading this section.'}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
              <button
                onClick={this.handleReset}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
              <button
                onClick={() => window.location.reload()}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-colors"
              >
                <Home className="w-4 h-4" />
                Reload Page
              </button>
            </div>

            {/* Error Details Toggle */}
            <button
              onClick={this.toggleDetails}
              className="flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mx-auto"
            >
              {this.state.showDetails ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  Hide Details
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  Show Details
                </>
              )}
            </button>

            {/* Error Details */}
            {this.state.showDetails && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 p-4 bg-gray-800/50 rounded-lg text-left overflow-auto max-h-64"
              >
                <p className="text-sm font-mono text-red-400 mb-2">
                  {this.state.error?.message || 'Unknown error'}
                </p>
                {this.state.errorInfo?.componentStack && (
                  <pre className="text-xs font-mono text-gray-500 whitespace-pre-wrap">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </motion.div>
            )}

            {/* Help Text */}
            <p className="text-xs text-gray-500 mt-6">
              If this problem persists, please contact support.
            </p>
          </div>
        </motion.div>
      );
    }

    return this.props.children;
  }
}

// HOC for wrapping components with error boundary
export function withFinancialErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  componentName?: string
) {
  return function WithErrorBoundary(props: P) {
    return (
      <FinancialErrorBoundary componentName={componentName}>
        <WrappedComponent {...props} />
      </FinancialErrorBoundary>
    );
  };
}

// Inline Error Display (for smaller sections)
export const InlineError: React.FC<{
  message?: string;
  onRetry?: () => void;
}> = ({ message = 'Failed to load data', onRetry }) => (
  <div className="flex items-center justify-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
    <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
    <span className="text-red-300 text-sm">{message}</span>
    {onRetry && (
      <button
        onClick={onRetry}
        className="text-sm text-red-400 hover:text-red-300 underline"
      >
        Retry
      </button>
    )}
  </div>
);

// Empty State Component
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}> = ({ icon, title, description, action }) => (
  <div className="text-center py-12 px-4">
    {icon && (
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-800 flex items-center justify-center text-gray-400">
        {icon}
      </div>
    )}
    <h3 className="text-lg font-medium text-white mb-2">{title}</h3>
    {description && <p className="text-gray-400 mb-6 max-w-sm mx-auto">{description}</p>}
    {action && (
      <button
        onClick={action.onClick}
        className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors"
      >
        {action.label}
      </button>
    )}
  </div>
);

export default FinancialErrorBoundary;
