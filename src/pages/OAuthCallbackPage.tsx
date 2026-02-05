/**
 * OAuth Callback Page
 *
 * Handles OAuth redirects from external CRM providers (HubSpot, Zoho, Salesforce)
 * Posts the authorization code back to the parent window that initiated the OAuth flow
 */

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { CRM_PROVIDERS, CRMProvider } from '../services/crmIntegrationService';

type CallbackStatus = 'processing' | 'success' | 'error';

const OAuthCallbackPage: React.FC = () => {
  const { provider } = useParams<{ provider: string }>();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<CallbackStatus>('processing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');
    const state = searchParams.get('state');

    // Handle error from OAuth provider
    if (error) {
      setStatus('error');
      setErrorMessage(errorDescription || error || 'Authorization failed');

      // Post error to parent window
      if (window.opener) {
        window.opener.postMessage(
          {
            type: 'oauth-callback',
            provider,
            error: errorDescription || error
          },
          window.location.origin
        );
      }
      return;
    }

    // Handle missing code
    if (!code) {
      setStatus('error');
      setErrorMessage('No authorization code received');

      if (window.opener) {
        window.opener.postMessage(
          {
            type: 'oauth-callback',
            provider,
            error: 'No authorization code received'
          },
          window.location.origin
        );
      }
      return;
    }

    // Post success to parent window
    if (window.opener) {
      window.opener.postMessage(
        {
          type: 'oauth-callback',
          provider,
          code,
          state
        },
        window.location.origin
      );

      setStatus('success');

      // Close popup after short delay
      setTimeout(() => {
        window.close();
      }, 1500);
    } else {
      // If not in popup, redirect to settings
      setStatus('success');
      setTimeout(() => {
        window.location.href = '/settings?tab=integrations&connected=' + provider;
      }, 1500);
    }
  }, [provider, searchParams]);

  // Validate provider
  const isValidProvider = provider && (provider as CRMProvider) in CRM_PROVIDERS;
  const providerMeta = isValidProvider
    ? CRM_PROVIDERS[provider as CRMProvider]
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 p-8 max-w-md w-full text-center">
        {/* Provider Icon */}
        {providerMeta && (
          <div className="text-5xl mb-4">{providerMeta.icon}</div>
        )}

        {/* Status Display */}
        {status === 'processing' && (
          <>
            <Loader2 className="w-12 h-12 text-blue-400 animate-spin mx-auto mb-4" />
            <h1 className="text-xl font-bold text-white mb-2">
              Connecting to {providerMeta?.name || provider}...
            </h1>
            <p className="text-gray-400">
              Please wait while we complete the connection.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-white mb-2">
              Connected to {providerMeta?.name || provider}!
            </h1>
            <p className="text-gray-400">
              This window will close automatically.
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-white mb-2">
              Connection Failed
            </h1>
            <p className="text-red-400 mb-4">{errorMessage}</p>
            <button
              onClick={() => window.close()}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
            >
              Close Window
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthCallbackPage;
