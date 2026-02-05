/**
 * Iverton Landing Page
 * A premium, production-ready landing page for AI automation and dashboard platform
 *
 * Tech Stack:
 * - React + TypeScript
 * - Tailwind CSS for styling
 * - Framer Motion for animations
 * - Lucide React for icons
 * - React Router for navigation
 * - Vite for build tooling
 *
 * Features:
 * - Fully responsive design (mobile, tablet, desktop)
 * - Smooth scroll navigation
 * - Premium animations and transitions
 * - SEO optimized
 * - Accessibility compliant
 *
 * Pages:
 * - / (Landing Page with 11 sections)
 * - /privacy-policy, /terms-of-service, /cookie-policy (Legal)
 * - /about-us, /careers, /blog, /press-kit (Company)
 * - /documentation, /api-reference, /support, /status (Resources)
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import CookiePolicy from './pages/CookiePolicy';
// Company pages
import AboutUs from './pages/AboutUs';
import Careers from './pages/Careers';
import Blog from './pages/Blog';
import PressKit from './pages/PressKit';
// Resources pages
import Documentation from './pages/Documentation';
import APIReference from './pages/APIReference';
import SupportCenter from './pages/SupportCenter';
import StatusPage from './pages/StatusPage';
// Other pages
import Contact from './pages/Contact';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

// Scroll to top on route change, or to hash element if present
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      // If there's a hash, scroll to that element
      const element = document.getElementById(hash.substring(1));
      if (element) {
        // Small delay to ensure the page has rendered
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    } else {
      // No hash, scroll to top
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return null;
};

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 relative overflow-hidden">
        {/* Background Effects - matching dashboard */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 -left-1/4 w-[800px] h-[800px] bg-gradient-to-r from-purple-600/15 via-violet-600/10 to-fuchsia-600/12 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 -right-1/4 w-[600px] h-[600px] bg-gradient-to-r from-blue-600/10 via-indigo-600/15 to-purple-600/12 rounded-full blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
          <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] bg-gradient-to-r from-violet-600/8 to-purple-600/12 rounded-full blur-2xl animate-pulse" style={{animationDelay: '4s'}}></div>
        </div>

        <ScrollToTop />

        <Routes>
          <Route path="/" element={<LandingPage />} />
          {/* Legal pages */}
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/cookie-policy" element={<CookiePolicy />} />
          {/* Company pages */}
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/press-kit" element={<PressKit />} />
          {/* Resources pages */}
          <Route path="/documentation" element={<Documentation />} />
          <Route path="/api-reference" element={<APIReference />} />
          <Route path="/support" element={<SupportCenter />} />
          <Route path="/status" element={<StatusPage />} />
          {/* Other pages */}
          <Route path="/contact" element={<Contact />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
