import { useCustomAuthStore } from '../stores/customAuthStore';
import { getAuthToken } from '../utils/authStorage';

export interface AnalyticsEvent {
  event: string;
  properties?: Record<string, any>;
  userId?: string;
  sessionId?: string;
  timestamp: Date;
}

export interface PageViewEvent {
  page: string;
  referrer?: string;
  properties?: Record<string, any>;
}

class AnalyticsService {
  private endpoint = '/api/analytics/events';
  private sessionId: string;
  private queue: AnalyticsEvent[] = [];
  private flushInterval: number = 5000; // Flush every 5 seconds
  private flushTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.sessionId = this.getOrCreateSessionId();
    this.startFlushTimer();
  }

  private getOrCreateSessionId(): string {
    let sessionId = sessionStorage.getItem('analytics_session_id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('analytics_session_id', sessionId);
    }
    return sessionId;
  }

  private startFlushTimer() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }

  private async flush() {
    if (this.queue.length === 0) return;

    const events = [...this.queue];
    this.queue = [];

    try {
      await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken() || ''}`
        },
        body: JSON.stringify({ events })
      });
    } catch (error) {
      console.error('Failed to send analytics events:', error);
      // Re-queue failed events
      this.queue.unshift(...events);
    }
  }

  async track(event: string, properties?: Record<string, any>) {
    const user = useCustomAuthStore.getState().user;

    const analyticsEvent: AnalyticsEvent = {
      event,
      properties: {
        ...properties,
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        url: window.location.href,
        path: window.location.pathname,
      },
      userId: user?.id,
      sessionId: this.sessionId,
      timestamp: new Date()
    };

    this.queue.push(analyticsEvent);

    // Flush immediately for critical events
    if (this.isCriticalEvent(event)) {
      await this.flush();
    }
  }

  private isCriticalEvent(event: string): boolean {
    const criticalEvents = [
      'signup_completed',
      'payment_completed',
      'error_occurred',
      'user_logout'
    ];
    return criticalEvents.includes(event);
  }

  trackPageView(page: string, properties?: Record<string, any>) {
    this.track('page_view', {
      page,
      referrer: document.referrer,
      ...properties
    });
  }

  // =============================================================================
  // USER LIFECYCLE EVENTS
  // =============================================================================

  signupStarted(properties?: Record<string, any>) {
    this.track('signup_started', properties);
  }

  signupCompleted(properties?: Record<string, any>) {
    this.track('signup_completed', properties);
  }

  loginCompleted(properties?: Record<string, any>) {
    this.track('login_completed', properties);
  }

  logoutCompleted() {
    this.track('user_logout');
  }

  emailVerified() {
    this.track('email_verified');
  }

  // =============================================================================
  // ONBOARDING EVENTS
  // =============================================================================

  onboardingStarted() {
    this.track('onboarding_started');
  }

  onboardingStepCompleted(step: number | string, properties?: Record<string, any>) {
    this.track('onboarding_step_completed', {
      step,
      ...properties
    });
  }

  onboardingCompleted(properties?: Record<string, any>) {
    this.track('onboarding_completed', properties);
  }

  onboardingSkipped(step?: number | string) {
    this.track('onboarding_skipped', { step });
  }

  // =============================================================================
  // ACTIVATION EVENTS (First Value)
  // =============================================================================

  firstClientAdded(properties?: Record<string, any>) {
    this.track('first_client_added', properties);
  }

  firstCampaignCreated(campaignType?: string) {
    this.track('first_campaign_created', { campaignType });
  }

  firstAutomationRun(workflowType?: string) {
    this.track('first_automation_run', { workflowType });
  }

  firstReportGenerated(reportType?: string) {
    this.track('first_report_generated', { reportType });
  }

  firstContentGenerated(contentType?: string) {
    this.track('first_content_generated', { contentType });
  }

  firstIntegrationConnected(integration?: string) {
    this.track('first_integration_connected', { integration });
  }

  // =============================================================================
  // FEATURE USAGE EVENTS
  // =============================================================================

  widgetAdded(widgetType: string) {
    this.track('widget_added', { widgetType });
  }

  widgetRemoved(widgetType: string) {
    this.track('widget_removed', { widgetType });
  }

  campaignCreated(properties?: Record<string, any>) {
    this.track('campaign_created', properties);
  }

  campaignLaunched(campaignId: string) {
    this.track('campaign_launched', { campaignId });
  }

  workflowCreated(properties?: Record<string, any>) {
    this.track('workflow_created', properties);
  }

  workflowExecuted(workflowId: string, success: boolean) {
    this.track('workflow_executed', { workflowId, success });
  }

  reportGenerated(reportType: string) {
    this.track('report_generated', { reportType });
  }

  reportDownloaded(reportType: string, format: string) {
    this.track('report_downloaded', { reportType, format });
  }

  fileUploaded(properties?: Record<string, any>) {
    this.track('file_uploaded', properties);
  }

  noteCreated() {
    this.track('note_created');
  }

  contactAdded() {
    this.track('contact_added');
  }

  dealCreated(properties?: Record<string, any>) {
    this.track('deal_created', properties);
  }

  // =============================================================================
  // MONETIZATION EVENTS
  // =============================================================================

  upgradeClicked(fromPlan?: string, toPlan?: string) {
    this.track('upgrade_clicked', { fromPlan, toPlan });
  }

  pricingPageViewed() {
    this.track('pricing_page_viewed');
  }

  paymentStarted(plan?: string, amount?: number) {
    this.track('payment_started', { plan, amount });
  }

  paymentCompleted(plan: string, amount: number, currency: string = 'USD') {
    this.track('payment_completed', { plan, amount, currency });
  }

  paymentFailed(reason?: string) {
    this.track('payment_failed', { reason });
  }

  subscriptionCancelled(reason?: string) {
    this.track('subscription_cancelled', { reason });
  }

  // =============================================================================
  // ENGAGEMENT EVENTS
  // =============================================================================

  searchPerformed(query: string, resultsCount: number) {
    this.track('search_performed', { query, resultsCount });
  }

  filterApplied(filterType: string, filterValue: any) {
    this.track('filter_applied', { filterType, filterValue });
  }

  dashboardRefreshed() {
    this.track('dashboard_refreshed');
  }

  helpArticleViewed(articleId: string) {
    this.track('help_article_viewed', { articleId });
  }

  feedbackSubmitted(rating?: number, comment?: string) {
    this.track('feedback_submitted', { rating, comment });
  }

  // =============================================================================
  // ERROR TRACKING
  // =============================================================================

  errorOccurred(error: Error, context?: Record<string, any>) {
    this.track('error_occurred', {
      errorMessage: error.message,
      errorStack: error.stack,
      ...context
    });
  }

  apiErrorOccurred(endpoint: string, statusCode: number, errorMessage?: string) {
    this.track('api_error', {
      endpoint,
      statusCode,
      errorMessage
    });
  }

  // =============================================================================
  // CLEANUP
  // =============================================================================

  destroy() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    this.flush(); // Final flush before destroying
  }
}

// Singleton instance
export const analytics = new AnalyticsService();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    analytics.destroy();
  });
}
