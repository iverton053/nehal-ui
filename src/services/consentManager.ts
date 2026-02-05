/**
 * Centralized Consent Manager
 *
 * This service manages user cookie/tracking consent across the application.
 * It provides a single source of truth for consent state and notifies
 * all subscribers when consent changes.
 *
 * Usage:
 *   import { consentManager } from './services/consentManager';
 *
 *   // Check if analytics is allowed
 *   if (consentManager.isAllowed('analytics')) { ... }
 *
 *   // Subscribe to consent changes
 *   consentManager.subscribe((preferences) => { ... });
 */

export interface CookiePreferences {
  necessary: boolean;      // Always true - essential cookies
  analytics: boolean;      // Usage tracking, performance monitoring
  marketing: boolean;      // Advertising, retargeting pixels
  personalization: boolean; // UI preferences, recommendations
}

type ConsentCategory = keyof CookiePreferences;
type ConsentListener = (preferences: CookiePreferences) => void;

const COOKIE_CONSENT_KEY = 'iverton_cookie_consent';
const COOKIE_PREFERENCES_KEY = 'iverton_cookie_preferences';

// Default preferences (most restrictive)
const DEFAULT_PREFERENCES: CookiePreferences = {
  necessary: true,
  analytics: false,
  marketing: false,
  personalization: false,
};

class ConsentManager {
  private preferences: CookiePreferences = { ...DEFAULT_PREFERENCES };
  private listeners: Set<ConsentListener> = new Set();
  private initialized: boolean = false;
  private consentGiven: boolean = false;

  constructor() {
    this.loadFromStorage();
    this.setupEventListeners();
  }

  /**
   * Load consent preferences from storage
   */
  private loadFromStorage(): void {
    try {
      // Check if consent has been given
      const consentTimestamp = localStorage.getItem(COOKIE_CONSENT_KEY);
      this.consentGiven = !!consentTimestamp;

      // Load preferences
      const savedPreferences = localStorage.getItem(COOKIE_PREFERENCES_KEY);
      if (savedPreferences) {
        const parsed = JSON.parse(savedPreferences);
        this.preferences = {
          necessary: true, // Always true
          analytics: !!parsed.analytics,
          marketing: !!parsed.marketing,
          personalization: !!parsed.personalization,
        };
      }

      this.initialized = true;
    } catch (e) {
      console.warn('[ConsentManager] Error loading preferences:', e);
      this.preferences = { ...DEFAULT_PREFERENCES };
    }
  }

  /**
   * Setup event listeners for consent updates from the banner
   */
  private setupEventListeners(): void {
    // Listen for consent updates from CookieConsentBanner
    window.addEventListener('cookieConsentUpdated', ((event: CustomEvent<CookiePreferences>) => {
      this.updatePreferences(event.detail);
    }) as EventListener);

    // Also listen for storage changes (for multi-tab sync)
    window.addEventListener('storage', (event) => {
      if (event.key === COOKIE_PREFERENCES_KEY && event.newValue) {
        try {
          const newPrefs = JSON.parse(event.newValue);
          this.updatePreferences(newPrefs, false); // Don't save again
        } catch (e) {
          console.warn('[ConsentManager] Error parsing storage event:', e);
        }
      }
    });
  }

  /**
   * Update preferences and notify all listeners
   */
  private updatePreferences(newPreferences: Partial<CookiePreferences>, save: boolean = true): void {
    const previousAnalytics = this.preferences.analytics;
    const previousMarketing = this.preferences.marketing;

    this.preferences = {
      necessary: true,
      analytics: !!newPreferences.analytics,
      marketing: !!newPreferences.marketing,
      personalization: !!newPreferences.personalization,
    };
    this.consentGiven = true;

    if (save) {
      this.saveToStorage();
    }

    // Notify all listeners
    this.notifyListeners();

    // Handle analytics state change
    if (previousAnalytics && !this.preferences.analytics) {
      this.disableAnalytics();
    } else if (!previousAnalytics && this.preferences.analytics) {
      this.enableAnalytics();
    }

    // Handle marketing state change
    if (previousMarketing && !this.preferences.marketing) {
      this.disableMarketing();
    } else if (!previousMarketing && this.preferences.marketing) {
      this.enableMarketing();
    }

    console.log('[ConsentManager] Preferences updated:', this.preferences);
  }

  /**
   * Save current preferences to storage
   */
  private saveToStorage(): void {
    try {
      localStorage.setItem(COOKIE_PREFERENCES_KEY, JSON.stringify(this.preferences));
      localStorage.setItem(COOKIE_CONSENT_KEY, new Date().toISOString());
    } catch (e) {
      console.error('[ConsentManager] Error saving preferences:', e);
    }
  }

  /**
   * Notify all registered listeners of consent changes
   */
  private notifyListeners(): void {
    this.listeners.forEach((listener) => {
      try {
        listener({ ...this.preferences });
      } catch (e) {
        console.error('[ConsentManager] Error in listener:', e);
      }
    });
  }

  /**
   * Enable analytics tracking (called when user grants analytics consent)
   */
  private enableAnalytics(): void {
    // Initialize Google Analytics if configured
    const gaId = import.meta.env.VITE_GOOGLE_ANALYTICS_ID;
    if (gaId && typeof window !== 'undefined') {
      this.loadGoogleAnalytics(gaId);
    }

    // Dispatch event for other services to hook into
    window.dispatchEvent(new CustomEvent('analyticsEnabled'));
  }

  /**
   * Disable analytics tracking
   */
  private disableAnalytics(): void {
    // Disable Google Analytics
    if (typeof window !== 'undefined' && (window as any).gtag) {
      // Set consent mode to denied
      (window as any).gtag('consent', 'update', {
        analytics_storage: 'denied',
      });
    }

    // Remove GA cookies
    this.deleteCookiesByPrefix('_ga');
    this.deleteCookiesByPrefix('_gid');
    this.deleteCookiesByPrefix('_gat');

    // Dispatch event for other services
    window.dispatchEvent(new CustomEvent('analyticsDisabled'));
  }

  /**
   * Enable marketing/advertising
   */
  private enableMarketing(): void {
    // Update Google consent mode
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
      });
    }

    window.dispatchEvent(new CustomEvent('marketingEnabled'));
  }

  /**
   * Disable marketing/advertising
   */
  private disableMarketing(): void {
    // Update Google consent mode
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    }

    // Remove marketing cookies
    this.deleteCookiesByPrefix('_fbp');  // Facebook
    this.deleteCookiesByPrefix('_gcl');  // Google Ads

    window.dispatchEvent(new CustomEvent('marketingDisabled'));
  }

  /**
   * Load Google Analytics script dynamically
   */
  private loadGoogleAnalytics(measurementId: string): void {
    if (document.getElementById('ga-script')) return;

    // Set default consent state
    (window as any).dataLayer = (window as any).dataLayer || [];
    function gtag(...args: any[]) {
      (window as any).dataLayer.push(args);
    }
    (window as any).gtag = gtag;

    // Default consent - will be updated based on user preference
    gtag('consent', 'default', {
      analytics_storage: this.preferences.analytics ? 'granted' : 'denied',
      ad_storage: this.preferences.marketing ? 'granted' : 'denied',
      ad_user_data: this.preferences.marketing ? 'granted' : 'denied',
      ad_personalization: this.preferences.marketing ? 'granted' : 'denied',
      functionality_storage: this.preferences.personalization ? 'granted' : 'denied',
      personalization_storage: this.preferences.personalization ? 'granted' : 'denied',
    });

    // Load the script
    const script = document.createElement('script');
    script.id = 'ga-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);

    script.onload = () => {
      gtag('js', new Date());
      gtag('config', measurementId, {
        anonymize_ip: true,
        cookie_flags: 'SameSite=None;Secure',
      });
      console.log('[ConsentManager] Google Analytics loaded');
    };
  }

  /**
   * Delete cookies by prefix
   */
  private deleteCookiesByPrefix(prefix: string): void {
    const cookies = document.cookie.split(';');
    cookies.forEach((cookie) => {
      const cookieName = cookie.split('=')[0].trim();
      if (cookieName.startsWith(prefix)) {
        // Delete for various paths and domains
        const domains = [window.location.hostname, '.' + window.location.hostname];
        const paths = ['/', ''];

        domains.forEach((domain) => {
          paths.forEach((path) => {
            document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path}; domain=${domain}`;
          });
        });
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
      }
    });
  }

  // ============================================
  // PUBLIC API
  // ============================================

  /**
   * Check if a specific consent category is allowed
   */
  isAllowed(category: ConsentCategory): boolean {
    return this.preferences[category] === true;
  }

  /**
   * Check if user has given any consent (accepted or rejected)
   */
  hasConsented(): boolean {
    return this.consentGiven;
  }

  /**
   * Get all current preferences
   */
  getPreferences(): CookiePreferences {
    return { ...this.preferences };
  }

  /**
   * Subscribe to consent changes
   * Returns unsubscribe function
   */
  subscribe(listener: ConsentListener): () => void {
    this.listeners.add(listener);

    // Immediately call with current preferences
    listener({ ...this.preferences });

    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Programmatically update consent (e.g., from settings page)
   */
  setConsent(category: ConsentCategory, allowed: boolean): void {
    if (category === 'necessary') return; // Can't disable necessary

    this.updatePreferences({
      ...this.preferences,
      [category]: allowed,
    });
  }

  /**
   * Accept all cookies
   */
  acceptAll(): void {
    this.updatePreferences({
      necessary: true,
      analytics: true,
      marketing: true,
      personalization: true,
    });
  }

  /**
   * Reject all non-essential cookies
   */
  rejectNonEssential(): void {
    this.updatePreferences({
      necessary: true,
      analytics: false,
      marketing: false,
      personalization: false,
    });
  }

  /**
   * Revoke all consent and reload page
   */
  revokeConsent(): void {
    try {
      localStorage.removeItem(COOKIE_CONSENT_KEY);
      localStorage.removeItem(COOKIE_PREFERENCES_KEY);

      // Clear consent cookie
      document.cookie = 'iverton_consent=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';

      // Clear analytics cookies
      this.deleteCookiesByPrefix('_ga');
      this.deleteCookiesByPrefix('_gid');
      this.deleteCookiesByPrefix('_gat');
      this.deleteCookiesByPrefix('_fbp');
      this.deleteCookiesByPrefix('_gcl');
    } catch (e) {
      console.error('[ConsentManager] Error revoking consent:', e);
    }

    window.location.reload();
  }

  /**
   * Initialize analytics if consent was previously given
   * Call this on app startup
   */
  initialize(): void {
    if (this.consentGiven && this.preferences.analytics) {
      this.enableAnalytics();
    }
    if (this.consentGiven && this.preferences.marketing) {
      this.enableMarketing();
    }
  }
}

// Export singleton instance
export const consentManager = new ConsentManager();

// Also export the class for testing
export { ConsentManager };

// React hook for using consent in components
import { useState, useEffect } from 'react';

export function useConsent() {
  const [preferences, setPreferences] = useState<CookiePreferences>(
    consentManager.getPreferences()
  );
  const [hasConsented, setHasConsented] = useState(consentManager.hasConsented());

  useEffect(() => {
    const unsubscribe = consentManager.subscribe((newPrefs) => {
      setPreferences(newPrefs);
      setHasConsented(consentManager.hasConsented());
    });

    return unsubscribe;
  }, []);

  return {
    preferences,
    hasConsented,
    isAllowed: (category: ConsentCategory) => preferences[category],
    acceptAll: () => consentManager.acceptAll(),
    rejectNonEssential: () => consentManager.rejectNonEssential(),
    setConsent: (category: ConsentCategory, allowed: boolean) =>
      consentManager.setConsent(category, allowed),
    revokeConsent: () => consentManager.revokeConsent(),
  };
}
