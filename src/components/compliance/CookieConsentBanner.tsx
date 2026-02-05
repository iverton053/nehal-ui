import { useState, useEffect, useCallback } from 'react';
import { X, Cookie, Shield, Settings } from 'lucide-react';
import { consentManager, useConsent, CookiePreferences } from '../../services/consentManager';
import { markCookieBannerSeen, getPrivacyPreferences } from '../../services/userPreferencesService';
import { useCustomAuthStore } from '../../stores/customAuthStore';

const COOKIE_CONSENT_KEY = 'iverton_cookie_consent';
const COOKIE_PREFERENCES_KEY = 'iverton_cookie_preferences';

// Helper to check if consent exists (checks both localStorage and cookie)
const hasExistingConsent = (): boolean => {
  try {
    // Check localStorage first
    const localConsent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (localConsent) return true;

    // Also check for actual cookie as backup
    const cookies = document.cookie.split(';');
    const consentCookie = cookies.find(c => c.trim().startsWith('iverton_consent='));
    if (consentCookie) return true;

    return false;
  } catch (e) {
    console.warn('Error checking consent:', e);
    return false;
  }
};

// Helper to get saved preferences
const getSavedPreferences = (): CookiePreferences | null => {
  try {
    const saved = localStorage.getItem(COOKIE_PREFERENCES_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.warn('Error parsing preferences:', e);
  }
  return null;
};

export default function CookieConsentBanner() {
  // Start with null to indicate "not yet checked"
  const [showBanner, setShowBanner] = useState<boolean | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>({
    necessary: true, // Always required
    analytics: false,
    marketing: false,
    personalization: false,
  });
  const { isAuthenticated } = useCustomAuthStore();

  useEffect(() => {
    const checkConsent = async () => {
      // First check localStorage (for non-logged-in users or cached state)
      const localConsentExists = hasExistingConsent();

      if (localConsentExists) {
        // User has already consented locally, don't show banner
        setShowBanner(false);

        // Load saved preferences
        const savedPrefs = getSavedPreferences();
        if (savedPrefs) {
          setPreferences(savedPrefs);
        }
        return;
      }

      // If user is authenticated, check backend preferences
      if (isAuthenticated) {
        try {
          const backendPrefs = await getPrivacyPreferences();
          if (backendPrefs?.hasSeenCookieBanner) {
            // User has already seen banner (stored in their account)
            setShowBanner(false);
            return;
          }
        } catch (error) {
          console.warn('Failed to check backend preferences:', error);
        }
      }

      // No consent found anywhere, show the banner
      setShowBanner(true);
    };

    checkConsent();
  }, [isAuthenticated]);

  const saveConsent = useCallback(async (acceptAll: boolean = false) => {
    const finalPreferences = acceptAll
      ? { necessary: true, analytics: true, marketing: true, personalization: true }
      : preferences;

    const consentDate = new Date().toISOString();

    try {
      // Save to localStorage
      localStorage.setItem(COOKIE_CONSENT_KEY, consentDate);
      localStorage.setItem(COOKIE_PREFERENCES_KEY, JSON.stringify(finalPreferences));

      // Also set an actual cookie as backup (expires in 1 year)
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      document.cookie = `iverton_consent=${consentDate}; expires=${expiryDate.toUTCString()}; path=/; SameSite=Lax`;

      // If authenticated, also save to backend (persists across devices/logins)
      if (isAuthenticated) {
        await markCookieBannerSeen();
      }
    } catch (e) {
      console.error('Error saving consent:', e);
    }

    setPreferences(finalPreferences);
    setShowBanner(false);
    setShowSettings(false);

    // Dispatch event for analytics to listen
    window.dispatchEvent(new CustomEvent('cookieConsentUpdated', { detail: finalPreferences }));
  }, [preferences, isAuthenticated]);

  const rejectNonEssential = useCallback(async () => {
    const minimalPreferences: CookiePreferences = {
      necessary: true,
      analytics: false,
      marketing: false,
      personalization: false,
    };

    const consentDate = new Date().toISOString();

    try {
      // Save to localStorage
      localStorage.setItem(COOKIE_CONSENT_KEY, consentDate);
      localStorage.setItem(COOKIE_PREFERENCES_KEY, JSON.stringify(minimalPreferences));

      // Also set an actual cookie as backup (expires in 1 year)
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      document.cookie = `iverton_consent=${consentDate}; expires=${expiryDate.toUTCString()}; path=/; SameSite=Lax`;

      // If authenticated, also save to backend (persists across devices/logins)
      if (isAuthenticated) {
        await markCookieBannerSeen();
      }
    } catch (e) {
      console.error('Error saving consent:', e);
    }

    setPreferences(minimalPreferences);
    setShowBanner(false);
    setShowSettings(false);

    window.dispatchEvent(new CustomEvent('cookieConsentUpdated', { detail: minimalPreferences }));
  }, [isAuthenticated]);

  // Don't render anything while checking or if consent already given
  if (showBanner === null || showBanner === false) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4">
      <div className="max-w-4xl mx-auto bg-gray-900 border border-gray-700 rounded-xl shadow-2xl">
        {!showSettings ? (
          // Main banner
          <div className="p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-purple-500/20 rounded-lg">
                <Cookie className="w-6 h-6 text-purple-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-white mb-2">
                  We value your privacy
                </h3>
                <p className="text-gray-400 text-sm mb-4">
                  We use cookies to enhance your browsing experience, serve personalized content,
                  and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.
                  You can customize your preferences or reject non-essential cookies.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => saveConsent(true)}
                    className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
                  >
                    Accept All
                  </button>
                  <button
                    onClick={rejectNonEssential}
                    className="px-5 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                  >
                    Reject Non-Essential
                  </button>
                  <button
                    onClick={() => setShowSettings(true)}
                    className="px-5 py-2.5 border border-gray-600 hover:border-gray-500 text-gray-300 rounded-lg font-medium transition-colors flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" />
                    Customize
                  </button>
                </div>
                <p className="text-gray-500 text-xs mt-4">
                  By using our site, you acknowledge that you have read and understand our{' '}
                  <a href="/privacy" className="text-purple-400 hover:underline">Privacy Policy</a>
                  {' '}and{' '}
                  <a href="/terms" className="text-purple-400 hover:underline">Terms of Service</a>.
                </p>
              </div>
              <button
                onClick={rejectNonEssential}
                className="p-2 text-gray-400 hover:text-white transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          // Settings panel
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Shield className="w-6 h-6 text-purple-400" />
                <h3 className="text-lg font-semibold text-white">Cookie Preferences</h3>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="p-2 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              {/* Necessary Cookies */}
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-white font-medium">Necessary Cookies</h4>
                    <p className="text-gray-400 text-sm mt-1">
                      Essential for the website to function. Cannot be disabled.
                    </p>
                  </div>
                  <div className="px-3 py-1 bg-green-500/20 text-green-400 text-sm rounded-full">
                    Always Active
                  </div>
                </div>
              </div>

              {/* Analytics Cookies */}
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-white font-medium">Analytics Cookies</h4>
                    <p className="text-gray-400 text-sm mt-1">
                      Help us understand how visitors interact with our website.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.analytics}
                      onChange={(e) => setPreferences({ ...preferences, analytics: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>

              {/* Marketing Cookies */}
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-white font-medium">Marketing Cookies</h4>
                    <p className="text-gray-400 text-sm mt-1">
                      Used to track visitors across websites for advertising purposes.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.marketing}
                      onChange={(e) => setPreferences({ ...preferences, marketing: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>

              {/* Personalization Cookies */}
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-white font-medium">Personalization Cookies</h4>
                    <p className="text-gray-400 text-sm mt-1">
                      Allow the website to remember choices you make and provide enhanced features.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.personalization}
                      onChange={(e) => setPreferences({ ...preferences, personalization: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => saveConsent(false)}
                className="flex-1 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
              >
                Save Preferences
              </button>
              <button
                onClick={() => saveConsent(true)}
                className="px-5 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
              >
                Accept All
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Export helper function to check consent status
export function getCookieConsent(): CookiePreferences | null {
  return consentManager.getPreferences();
}

// Export helper to check if consent has been given
export function hasGivenConsent(): boolean {
  return consentManager.hasConsented();
}

// Export function to revoke consent (for settings page)
export function revokeCookieConsent(): void {
  consentManager.revokeConsent();
}

// Export function to check if specific category is allowed
export function isConsentAllowed(category: keyof CookiePreferences): boolean {
  return consentManager.isAllowed(category);
}

// Re-export the hook for convenience
export { useConsent } from '../../services/consentManager';
