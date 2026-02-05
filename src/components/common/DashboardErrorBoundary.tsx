import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RefreshCcw, Home, Mail, Bug } from 'lucide-react';
import { COMPANY_CONFIG } from '../../config/api';

interface DashboardErrorBoundaryProps {
  children: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface DashboardErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string | null;
}

/**
 * Root-level Error Boundary for the entire Dashboard
 * This serves as a last-resort safety net when section-level error boundaries fail
 * or when errors occur outside of section boundaries.
 */
class DashboardErrorBoundary extends Component<DashboardErrorBoundaryProps, DashboardErrorBoundaryState> {
  constructor(props: DashboardErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null
    };
  }

  static getDerivedStateFromError(error: Error): Partial<DashboardErrorBoundaryState> {
    // Generate a unique error ID for tracking
    const errorId = `ERR-${Date.now().toString(36).toUpperCase()}`;
    return {
      hasError: true,
      error,
      errorId
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error details
    if (import.meta.env.DEV) {
      console.group('🔥 Critical Dashboard Error');
      console.error('Error ID:', this.state.errorId);
      console.error('Error:', error);
      console.error('Component Stack:', errorInfo.componentStack);
      console.groupEnd();
    }

    this.setState({ errorInfo });

    // Call optional error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Production error reporting
    // TODO: Integrate with error tracking service
    // if (import.meta.env.PROD) {
    //   reportCriticalError({
    //     errorId: this.state.errorId,
    //     error,
    //     componentStack: errorInfo.componentStack,
    //     url: window.location.href,
    //     timestamp: new Date().toISOString()
    //   });
    // }
  }

  handleRefresh = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleReportIssue = () => {
    const { error, errorId } = this.state;
    const subject = encodeURIComponent(`Dashboard Error Report - ${errorId}`);
    const body = encodeURIComponent(
      `Error ID: ${errorId}\n` +
      `URL: ${window.location.href}\n` +
      `Time: ${new Date().toISOString()}\n` +
      `Error: ${error?.message || 'Unknown error'}\n\n` +
      `Please describe what you were doing when this error occurred:\n`
    );
    window.location.href = `mailto:${COMPANY_CONFIG.emails.support}?subject=${subject}&body=${body}`;
  };

  render() {
    const { hasError, error, errorId } = this.state;
    const isDev = import.meta.env.DEV;

    if (hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
          <div className="max-w-lg w-full">
            {/* Error Card */}
            <div className="bg-gray-800/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-8 shadow-2xl">
              {/* Header */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-red-500/10 rounded-full mb-4">
                  <AlertOctagon className="w-10 h-10 text-red-400" />
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">
                  Dashboard Error
                </h1>
                <p className="text-gray-400">
                  We encountered an unexpected error. Don't worry, your data is safe.
                </p>
              </div>

              {/* Error ID for support */}
              {errorId && (
                <div className="bg-gray-900/50 rounded-lg p-3 mb-6 text-center">
                  <p className="text-xs text-gray-500 mb-1">Error Reference</p>
                  <code className="text-sm text-purple-400 font-mono">{errorId}</code>
                </div>
              )}

              {/* Dev mode error details */}
              {isDev && error && (
                <div className="mb-6 p-4 bg-red-900/20 border border-red-500/30 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Bug className="w-4 h-4 text-red-400" />
                    <span className="text-sm font-medium text-red-400">Development Mode</span>
                  </div>
                  <p className="text-sm text-red-300 font-mono break-all mb-2">
                    {error.message}
                  </p>
                  {error.stack && (
                    <details className="mt-2">
                      <summary className="text-xs text-red-500 cursor-pointer hover:text-red-400">
                        Show stack trace
                      </summary>
                      <pre className="mt-2 text-xs text-red-400/70 overflow-auto max-h-40 p-2 bg-gray-900/50 rounded">
                        {error.stack}
                      </pre>
                    </details>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={this.handleRefresh}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-purple-500 text-white rounded-xl hover:bg-purple-600 transition-colors font-medium"
                >
                  <RefreshCcw className="w-5 h-5" />
                  Refresh Dashboard
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={this.handleGoHome}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                  >
                    <Home className="w-4 h-4" />
                    Home
                  </button>
                  <button
                    onClick={this.handleReportIssue}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    Report Issue
                  </button>
                </div>
              </div>
            </div>

            {/* Footer hint */}
            <p className="text-center text-gray-500 text-sm mt-4">
              If this issue persists, please contact support with the error reference above.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default DashboardErrorBoundary;
