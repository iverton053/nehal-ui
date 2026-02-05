/**
 * Routes Configuration
 *
 * Centralizes all application routes with React Router v7
 * Provides type-safe navigation throughout the app
 */

import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { LoadingSpinner } from '../components/common';

// Lazy load pages for code splitting
const DashboardLayout = lazy(() => import('./DashboardLayout'));
const TermsConditions = lazy(() => import('../pages/TermsConditions'));
const PrivacyPolicy = lazy(() => import('../pages/PrivacyPolicy'));
const CCPANotice = lazy(() => import('../pages/CCPANotice'));
const GDPRCompliance = lazy(() => import('../pages/GDPRCompliance'));
// AddClientPage removed - now using CRM Onboarding tab
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));
const AcceptInvitationPage = lazy(() => import('../pages/AcceptInvitationPage'));
const ClientPortalApp = lazy(() => import('../components/client-portal/ClientPortalApp'));
const OAuthCallbackPage = lazy(() => import('../pages/OAuthCallbackPage'));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 flex items-center justify-center">
    <LoadingSpinner size="lg" text="Loading..." />
  </div>
);

// Suspense wrapper for lazy components
const LazyPage = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<PageLoader />}>
    {children}
  </Suspense>
);

/**
 * All valid dashboard section routes
 * These map to the activeSection values in the sidebar
 */
export const DASHBOARD_SECTIONS = [
  'overview',
  'workflow-hub',
  'campaigns',
  'email-marketing',
  'cold-email',
  'social-media',
  'seo',
  'file-manager',
  'brand-assets',
  'notes',
  'tasks',
  'communication',
  'content-approval',
  'knowledge-base',
  'integrations',
  'crm',
  'portals',
  'financial',
  'ad-copy-generator',
  'ai-script-generator',
  'blog-post-generator',
  'landing-page-copy-generator',
  'content-repurposer',
  'ai-content-studio',
  'analytics',
  'reports',
  'predictive',
  'team',
  'history',
  'settings',
  'automations',
  'widget-navigator-demo',
] as const;

export type DashboardSection = typeof DASHBOARD_SECTIONS[number];

/**
 * Check if a string is a valid dashboard section
 */
export const isValidSection = (section: string): section is DashboardSection => {
  return DASHBOARD_SECTIONS.includes(section as DashboardSection);
};

/**
 * Route configuration for the application
 */
export const router = createBrowserRouter([
  // Public routes (no auth required)
  {
    path: '/terms',
    element: <LazyPage><TermsConditions /></LazyPage>,
  },
  {
    path: '/privacy',
    element: <LazyPage><PrivacyPolicy /></LazyPage>,
  },
  {
    path: '/ccpa',
    element: <LazyPage><CCPANotice /></LazyPage>,
  },
  {
    path: '/california-privacy',
    element: <Navigate to="/ccpa" replace />,
  },
  {
    path: '/gdpr',
    element: <LazyPage><GDPRCompliance /></LazyPage>,
  },
  {
    path: '/reset-password',
    element: <LazyPage><ResetPasswordPage /></LazyPage>,
  },
  {
    path: '/accept-invitation',
    element: <LazyPage><AcceptInvitationPage /></LazyPage>,
  },

  // OAuth callback route for CRM integrations (HubSpot, Zoho, Salesforce)
  {
    path: '/oauth/callback/:provider',
    element: <LazyPage><OAuthCallbackPage /></LazyPage>,
  },

  // Client Portal routes (public)
  {
    path: '/portal/:slug/*',
    element: <LazyPage><ClientPortalApp /></LazyPage>,
  },

  // Protected routes (require auth)
  {
    // Redirect old add-client route to CRM onboarding tab
    path: '/add-client',
    element: <Navigate to="/dashboard/crm?tab=onboarding" replace />,
  },

  // Dashboard routes
  {
    path: '/',
    element: <LazyPage><DashboardLayout /></LazyPage>,
    children: [
      // Default redirect to overview
      {
        index: true,
        element: <Navigate to="/dashboard/overview" replace />,
      },
    ],
  },
  {
    path: '/dashboard',
    element: <LazyPage><DashboardLayout /></LazyPage>,
    children: [
      // Default redirect to overview
      {
        index: true,
        element: <Navigate to="/dashboard/overview" replace />,
      },
      // Dynamic section route
      {
        path: ':section',
        element: <Outlet />,
      },
      // Nested routes for future expansion (e.g., /dashboard/crm/contacts/123)
      {
        path: ':section/:subSection',
        element: <Outlet />,
      },
      {
        path: ':section/:subSection/:id',
        element: <Outlet />,
      },
    ],
  },

  // Catch-all redirect to dashboard
  {
    path: '*',
    element: <Navigate to="/dashboard/overview" replace />,
  },
]);

/**
 * Helper to build dashboard URLs
 */
export const buildDashboardUrl = (section: DashboardSection, subSection?: string, id?: string): string => {
  let url = `/dashboard/${section}`;
  if (subSection) url += `/${subSection}`;
  if (id) url += `/${id}`;
  return url;
};

/**
 * Navigation helpers for programmatic routing
 */
export const dashboardRoutes = {
  // Main
  overview: '/dashboard/overview',
  workflowHub: '/dashboard/workflow-hub',

  // Marketing
  campaigns: '/dashboard/campaigns',
  emailMarketing: '/dashboard/email-marketing',
  coldEmail: '/dashboard/cold-email',
  socialMedia: '/dashboard/social-media',
  seo: '/dashboard/seo',

  // Content
  fileManager: '/dashboard/file-manager',
  brandAssets: '/dashboard/brand-assets',
  notes: '/dashboard/notes',
  contentApproval: '/dashboard/content-approval',
  knowledgeBase: '/dashboard/knowledge-base',

  // Operations
  tasks: '/dashboard/tasks',
  communication: '/dashboard/communication',
  integrations: '/dashboard/integrations',
  automations: '/dashboard/automations',

  // Business
  crm: '/dashboard/crm',
  portals: '/dashboard/portals',
  financial: '/dashboard/financial',
  team: '/dashboard/team',

  // Content Generation
  adCopyGenerator: '/dashboard/ad-copy-generator',
  aiScriptGenerator: '/dashboard/ai-script-generator',
  blogPostGenerator: '/dashboard/blog-post-generator',
  landingPageCopyGenerator: '/dashboard/landing-page-copy-generator',
  contentRepurposer: '/dashboard/content-repurposer',

  // Insights
  analytics: '/dashboard/analytics',
  reports: '/dashboard/reports',
  predictive: '/dashboard/predictive',

  // Settings
  settings: '/dashboard/settings',
  history: '/dashboard/history',
} as const;

export default router;
