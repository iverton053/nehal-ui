/**
 * Landing Page Component
 * Main landing page with all sections
 */

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Hero from '../sections/Hero';
import FeaturesNew from '../sections/FeaturesNew';
import AIShowcase from '../sections/AIShowcase';
import Integrations from '../sections/Integrations';
import UseCases from '../sections/UseCases';
import HowItWorks from '../sections/HowItWorks';
import SystemArchitecture from '../sections/SystemArchitecture';
import TrustSecurity from '../sections/TrustSecurity';
import Testimonials from '../sections/Testimonials';
import Pricing from '../sections/Pricing';
import FAQ from '../sections/FAQ';
import FinalCTA from '../sections/FinalCTA';

const LandingPage = () => {
  return (
    <>
      {/* Navigation */}
      <Navbar />

      {/* Main Content */}
      <main>
        {/* Hero Section - Main value proposition */}
        <Hero />

        {/* System Architecture - Animated data flow diagram */}
        <SystemArchitecture />

        {/* Comprehensive Features Section - 8 categories with 32 features */}
        <FeaturesNew />

        {/* AI Automation Showcase */}
        <AIShowcase />

        {/* Integrations Showcase - 37+ platforms */}
        <Integrations />

        {/* Use Cases - Industry-specific solutions */}
        <UseCases />

        {/* How It Works Section - 3 simple steps */}
        <HowItWorks />

        {/* Trust & Security Section */}
        <TrustSecurity />

        {/* Testimonials Section */}
        <Testimonials />

        {/* Pricing Section */}
        <Pricing />

        {/* FAQ Section */}
        <FAQ />

        {/* Final CTA Section */}
        <FinalCTA />
      </main>

      {/* Footer */}
      <Footer />
    </>
  );
};

export default LandingPage;
