import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  XCircle,
  WifiOff,
  Clock,
  RefreshCw,
  Zap,
  Shield,
  Info,
  ExternalLink
} from 'lucide-react';

interface ErrorMessageProps {
  error: any; // Can be string or error object from backend
  onRetry?: () => void;
  onDismiss?: () => void;
}

interface ParsedError {
  type: 'SERVICE_UNAVAILABLE' | 'TIMEOUT' | 'RATE_LIMIT' | 'VALIDATION_ERROR' | 'NETWORK_ERROR' | 'AI_ERROR' | 'UNKNOWN';
  message: string;
  suggestion: string;
  retryable: boolean;
  errorCode?: string;
  retryAfter?: number;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ error, onRetry, onDismiss }) => {
  // Parse error to extract type and details
  const parseError = (err: any): ParsedError => {
    // If error is a string, try to detect type from message
    if (typeof err === 'string') {
      // Rate limit error
      if (err.includes('rate limit') || err.includes('Too many')) {
        return {
          type: 'RATE_LIMIT',
          message: 'Rate limit exceeded',
          suggestion: 'You\'ve made too many requests. Please wait a few minutes before trying again.',
          retryable: true,
          errorCode: 'RATE_LIMIT'
        };
      }

      // Service unavailable
      if (err.includes('unavailable') || err.includes('service') || err.includes('down')) {
        return {
          type: 'SERVICE_UNAVAILABLE',
          message: 'Service temporarily unavailable',
          suggestion: 'The AI service is currently unavailable. Please try again in a few minutes.',
          retryable: true,
          errorCode: 'SERVICE_UNAVAILABLE'
        };
      }

      // Timeout
      if (err.includes('timeout') || err.includes('timed out')) {
        return {
          type: 'TIMEOUT',
          message: 'Request timed out',
          suggestion: 'The request took too long. Try simplifying your request or try again.',
          retryable: true,
          errorCode: 'TIMEOUT'
        };
      }

      // Network error
      if (err.includes('network') || err.includes('connection') || err.includes('fetch')) {
        return {
          type: 'NETWORK_ERROR',
          message: 'Network connection error',
          suggestion: 'Please check your internet connection and try again.',
          retryable: true,
          errorCode: 'NETWORK_ERROR'
        };
      }

      // Validation error
      if (err.includes('validation') || err.includes('invalid') || err.includes('required')) {
        return {
          type: 'VALIDATION_ERROR',
          message: 'Invalid input',
          suggestion: err, // Use the actual validation message
          retryable: false,
          errorCode: 'VALIDATION_ERROR'
        };
      }

      // AI error
      if (err.includes('AI') || err.includes('OpenAI') || err.includes('model')) {
        return {
          type: 'AI_ERROR',
          message: 'AI processing error',
          suggestion: 'The AI service encountered an error. Please try again or simplify your request.',
          retryable: true,
          errorCode: 'AI_ERROR'
        };
      }

      // Default unknown error
      return {
        type: 'UNKNOWN',
        message: 'An error occurred',
        suggestion: err || 'Something went wrong. Please try again.',
        retryable: true,
        errorCode: 'UNKNOWN'
      };
    }

    // If error is an object from backend
    if (err && typeof err === 'object') {
      const errorType = err.error || err.type || 'UNKNOWN';
      const retryAfter = err.retryAfter;

      return {
        type: errorType,
        message: getErrorTitle(errorType),
        suggestion: err.message || getErrorSuggestion(errorType),
        retryable: err.retryable !== false,
        errorCode: err.errorCode || errorType,
        retryAfter
      };
    }

    // Fallback
    return {
      type: 'UNKNOWN',
      message: 'An error occurred',
      suggestion: 'Something went wrong. Please try again.',
      retryable: true,
      errorCode: 'UNKNOWN'
    };
  };

  const getErrorTitle = (type: string): string => {
    const titles: Record<string, string> = {
      SERVICE_UNAVAILABLE: 'Service Unavailable',
      TIMEOUT: 'Request Timed Out',
      RATE_LIMIT: 'Rate Limit Exceeded',
      VALIDATION_ERROR: 'Invalid Input',
      NETWORK_ERROR: 'Network Error',
      AI_ERROR: 'AI Processing Error',
      UNKNOWN: 'Error'
    };
    return titles[type] || 'Error';
  };

  const getErrorSuggestion = (type: string): string => {
    const suggestions: Record<string, string> = {
      SERVICE_UNAVAILABLE: 'The AI service is temporarily unavailable. Please try again in a few minutes.',
      TIMEOUT: 'Your request took too long to process. Try simplifying your request or try again.',
      RATE_LIMIT: 'You\'ve exceeded the rate limit. Please wait a few minutes before trying again.',
      VALIDATION_ERROR: 'Please check your input and make sure all required fields are filled correctly.',
      NETWORK_ERROR: 'Please check your internet connection and try again.',
      AI_ERROR: 'The AI service encountered an error while processing your request. Please try again.',
      UNKNOWN: 'An unexpected error occurred. Please try again.'
    };
    return suggestions[type] || 'Please try again or contact support if the problem persists.';
  };

  const getErrorIcon = (type: string) => {
    const icons: Record<string, JSX.Element> = {
      SERVICE_UNAVAILABLE: <WifiOff className="w-5 h-5" />,
      TIMEOUT: <Clock className="w-5 h-5" />,
      RATE_LIMIT: <Shield className="w-5 h-5" />,
      VALIDATION_ERROR: <AlertTriangle className="w-5 h-5" />,
      NETWORK_ERROR: <WifiOff className="w-5 h-5" />,
      AI_ERROR: <Zap className="w-5 h-5" />,
      UNKNOWN: <AlertCircle className="w-5 h-5" />
    };
    return icons[type] || <AlertCircle className="w-5 h-5" />;
  };

  const getErrorColor = (type: string): { bg: string; border: string; text: string; button: string } => {
    const colors: Record<string, { bg: string; border: string; text: string; button: string }> = {
      SERVICE_UNAVAILABLE: { bg: 'bg-orange-500/20', border: 'border-orange-500/50', text: 'text-orange-300', button: 'bg-orange-600 hover:bg-orange-700' },
      TIMEOUT: { bg: 'bg-yellow-500/20', border: 'border-yellow-500/50', text: 'text-yellow-300', button: 'bg-yellow-600 hover:bg-yellow-700' },
      RATE_LIMIT: { bg: 'bg-purple-500/20', border: 'border-purple-500/50', text: 'text-purple-300', button: 'bg-purple-600 hover:bg-purple-700' },
      VALIDATION_ERROR: { bg: 'bg-amber-500/20', border: 'border-amber-500/50', text: 'text-amber-300', button: 'bg-amber-600 hover:bg-amber-700' },
      NETWORK_ERROR: { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-300', button: 'bg-red-600 hover:bg-red-700' },
      AI_ERROR: { bg: 'bg-pink-500/20', border: 'border-pink-500/50', text: 'text-pink-300', button: 'bg-pink-600 hover:bg-pink-700' },
      UNKNOWN: { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-300', button: 'bg-red-600 hover:bg-red-700' }
    };
    return colors[type] || colors.UNKNOWN;
  };

  const parsedError = parseError(error);
  const colors = getErrorColor(parsedError.type);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={`p-5 rounded-lg border ${colors.bg} ${colors.border}`}
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className={`flex-shrink-0 ${colors.text}`}>
          {getErrorIcon(parsedError.type)}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-2">
          {/* Title */}
          <div className="flex items-center justify-between">
            <h4 className={`font-semibold ${colors.text}`}>{parsedError.message}</h4>
            {parsedError.errorCode && (
              <span className="text-xs font-mono text-gray-500">
                {parsedError.errorCode}
              </span>
            )}
          </div>

          {/* Suggestion */}
          <p className="text-sm text-gray-300 leading-relaxed">
            {parsedError.suggestion}
          </p>

          {/* Retry after info */}
          {parsedError.retryAfter && (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Clock className="w-4 h-4" />
              <span>Retry available in {parsedError.retryAfter} seconds</span>
            </div>
          )}

          {/* Additional help for validation errors */}
          {parsedError.type === 'VALIDATION_ERROR' && (
            <div className="mt-3 p-3 bg-white/5 rounded-lg">
              <div className="flex items-start gap-2 text-xs text-gray-400">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-300 mb-1">Common issues:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Check that all required fields (*) are filled</li>
                    <li>Verify URLs are valid and properly formatted</li>
                    <li>Ensure text fields don't exceed length limits</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Additional help for rate limit */}
          {parsedError.type === 'RATE_LIMIT' && (
            <div className="mt-3 p-3 bg-white/5 rounded-lg">
              <div className="flex items-start gap-2 text-xs text-gray-400">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p>Maximum 10 content generation requests per 15 minutes. Consider upgrading for higher limits.</p>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 mt-4">
            {parsedError.retryable && onRetry && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onRetry}
                className={`px-4 py-2 ${colors.button} text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2`}
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </motion.button>
            )}

            {onDismiss && (
              <button
                onClick={onDismiss}
                className="px-4 py-2 bg-white/10 text-gray-300 rounded-lg text-sm font-medium hover:bg-white/20 transition-colors"
              >
                Dismiss
              </button>
            )}

            {/* Help link for persistent errors */}
            {parsedError.type === 'UNKNOWN' && (
              <a
                href="https://github.com/anthropics/claude-code/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto text-sm text-gray-400 hover:text-gray-300 transition-colors flex items-center gap-1"
              >
                Get Help
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ErrorMessage;
