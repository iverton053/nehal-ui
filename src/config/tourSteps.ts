/**
 * Guided Tour Steps Configuration
 *
 * Strategic tour steps designed to highlight key navigation features,
 * especially the scrollable sidebar and quick access tools.
 */

import { TourStep } from '../components/onboarding/GuidedTour';

/**
 * Main dashboard tour steps
 * These steps guide users through the key navigation elements
 */
export const dashboardTourSteps: TourStep[] = [
  // Step 1: Sidebar Overview
  {
    target: '[data-tour="sidebar"]',
    title: 'Navigation Sidebar',
    content:
      'This is your main navigation. It contains 7 sections with 30+ features. Remember: you need to scroll down in the sidebar to see all sections like Content Studio, Insights, and Workspace.',
    position: 'right',
  },
  // Step 2: Quick Access / Pinned
  {
    target: '[data-tour="pinned-section"]',
    title: 'Pinned Items',
    content:
      'Pin your most-used features here for quick access. Right-click any sidebar item and select "Pin to sidebar" to add it here.',
    position: 'right',
  },
  // Step 3: Recent Section
  {
    target: '[data-tour="recent-section"]',
    title: 'Recently Visited',
    content:
      'Your recently visited sections appear here automatically. Great for jumping back to where you were working.',
    position: 'right',
  },
  // Step 4: Marketing Section (visible)
  {
    target: '[data-tour="section-marketing"]',
    title: 'Marketing Tools',
    content:
      'Ad Campaigns, Email Marketing, Social Media, and SEO tools are all here. This section is expanded by default since these are commonly used features.',
    position: 'right',
  },
  // Step 5: Scroll Indicator
  {
    target: '[data-tour="sidebar-scroll"]',
    title: 'More Below!',
    content:
      'Scroll down in the sidebar to reveal more sections: Business & CRM, Content Studio, Insights & Reports, Workspace, and Settings.',
    position: 'right',
  },
  // Step 6: Header Search
  {
    target: '[data-tour="header-search"]',
    title: 'Search Bar',
    content:
      'Use this search bar to quickly find clients, campaigns, or any content. Type and see instant results.',
    position: 'bottom',
  },
  // Step 7: Command Bar Button
  {
    target: '[data-tour="command-bar-button"]',
    title: 'Command Bar (⌘K)',
    content:
      'Click here or press ⌘K (Mac) / Ctrl+K (Windows) to open the Command Bar. It\'s the fastest way to navigate to ANY feature without scrolling!',
    position: 'bottom',
  },
  // Step 8: New Button
  {
    target: '[data-tour="new-button"]',
    title: 'Quick Create',
    content:
      'Create new campaigns, clients, emails, and more with one click. All creation options in one convenient place.',
    position: 'bottom',
  },
  // Step 9: AI Assist Button
  {
    target: '[data-tour="ai-copilot-button"]',
    title: 'AI Assist',
    content:
      'Your AI assistant is always here to help! Ask questions about your data, get suggestions, or learn how to use any feature.',
    position: 'left',
  },
  // Step 10: Main Content Area
  {
    target: '[data-tour="main-content"]',
    title: 'Your Dashboard',
    content:
      'This is where all your content, analytics, and tools appear. Each section you select from the sidebar will display here.',
    position: 'center',
  },
  // Step 11: Complete
  {
    target: 'center',
    title: 'You\'re All Set!',
    content:
      'Remember: Press ⌘K anytime to quickly navigate, and scroll the sidebar to discover all features. The AI Assist is always available if you need help. Enjoy Iverton AI!',
    position: 'center',
  },
];

/**
 * Quick tour for returning users (shorter version)
 */
export const quickTourSteps: TourStep[] = [
  {
    target: '[data-tour="command-bar-button"]',
    title: 'Quick Navigation',
    content: 'Press ⌘K or Ctrl+K to instantly access any feature. No scrolling needed!',
    position: 'bottom',
  },
  {
    target: '[data-tour="ai-copilot-button"]',
    title: 'AI Assist',
    content: 'Need help? Click here to chat with your AI assistant anytime.',
    position: 'left',
  },
  {
    target: '[data-tour="sidebar-scroll"]',
    title: 'Scroll for More',
    content: 'Don\'t forget to scroll the sidebar - there are 7 sections with 30+ features!',
    position: 'right',
  },
];

/**
 * Feature-specific tours
 */
export const featureTours = {
  // Tour for new AI features
  aiFeatures: [
    {
      target: '[data-tour="ai-copilot-button"]',
      title: 'Meet AI Assist',
      content: 'Your new AI assistant can help with campaigns, analytics, and provide smart suggestions.',
      position: 'left' as const,
    },
    {
      target: '[data-tour="section-content"]',
      title: 'AI Generators',
      content: 'Scroll to Content Studio in the sidebar to find AI Generators for ad copy, blog posts, scripts, and more.',
      position: 'right' as const,
    },
  ],

  // Tour for CRM features
  crmFeatures: [
    {
      target: '[data-tour="section-business"]',
      title: 'Business & CRM',
      content: 'Manage clients, onboarding, and finances. Scroll down in the sidebar to find this section.',
      position: 'right' as const,
    },
  ],

  // Tour for analytics
  analyticsFeatures: [
    {
      target: '[data-tour="section-insights"]',
      title: 'Insights & Reports',
      content: 'Analytics, Reports, and Predictive Analytics live here. Scroll down in the sidebar to access them.',
      position: 'right' as const,
    },
  ],
};

/**
 * Get tour for first-time users based on their role
 */
export function getTourForRole(role: string): TourStep[] {
  switch (role) {
    case 'marketer':
      return dashboardTourSteps;
    case 'admin':
      return dashboardTourSteps;
    case 'viewer':
      return quickTourSteps;
    default:
      return dashboardTourSteps;
  }
}

export default dashboardTourSteps;
