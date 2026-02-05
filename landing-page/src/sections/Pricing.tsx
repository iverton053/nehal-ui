import { motion } from 'framer-motion';
import { Check, X, Sparkles, Zap, Building2, Crown, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';

// Razorpay type declaration
declare global {
  interface Window {
    Razorpay: any;
  }
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || '';

/**
 * Pricing Section
 * Displays pricing plans with features and Razorpay checkout integration
 */
const Pricing = () => {
  const [isAnnual, setIsAnnual] = useState(true);
  const [loading, setLoading] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load Razorpay script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const pricingTiers = [
    {
      id: 'starter',
      name: 'Starter',
      description: 'Perfect for freelancers and boutique agencies starting their journey',
      icon: Zap,
      monthlyPrice: 4999,
      annualPrice: 4166,
      gradient: 'from-blue-500 to-cyan-500',
      features: [
        { text: '5 Client Accounts', included: true },
        { text: '5 Team Members', included: true },
        { text: '5 Social Accounts', included: true },
        { text: '50 Scheduled Posts/month', included: true },
        { text: '1,000 Emails/month', included: true },
        { text: '2GB Storage', included: true },
        { text: '50 AI Credits (Basic)', included: true },
        { text: 'Basic Analytics', included: true },
        { text: 'Email Support', included: true },
        { text: 'CRM & Pipelines', included: false },
        { text: 'Workflow Automation', included: false },
        { text: 'White Labeling', included: false },
      ],
      cta: 'Get Started',
    },
    {
      id: 'growth',
      name: 'Growth',
      description: 'For growing agencies managing multiple clients with AI assistance',
      icon: Sparkles,
      monthlyPrice: 11999,
      annualPrice: 9999,
      gradient: 'from-purple-500 to-pink-500',
      popular: true,
      features: [
        { text: '25 Client Accounts', included: true },
        { text: '15 Team Members', included: true },
        { text: '15 Social Accounts', included: true },
        { text: '500 Scheduled Posts/month', included: true },
        { text: '15,000 Emails/month', included: true },
        { text: '25GB Storage', included: true },
        { text: '500 AI Credits/month', included: true },
        { text: 'CRM (5,000 contacts, 3 pipelines)', included: true },
        { text: 'Workflows (3 active)', included: true },
        { text: 'Priority Email Support', included: true },
        { text: 'Advanced Analytics', included: true },
        { text: 'White Labeling', included: false },
      ],
      cta: 'Get Started',
    },
    {
      id: 'agency_pro',
      name: 'Agency Pro',
      description: 'Full-featured solution for established agencies with premium needs',
      icon: Building2,
      monthlyPrice: 18999,
      annualPrice: 15833,
      gradient: 'from-orange-500 to-red-500',
      features: [
        { text: '60 Client Accounts', included: true },
        { text: '40 Team Members', included: true },
        { text: 'Unlimited Social Accounts', included: true },
        { text: '2,000 Scheduled Posts/month', included: true },
        { text: '50,000 Emails/month', included: true },
        { text: '100GB Storage', included: true },
        { text: '1,000 AI Credits/month', included: true },
        { text: 'Unlimited CRM', included: true },
        { text: 'Advanced Workflows (30 active)', included: true },
        { text: 'White Label Dashboard', included: true },
        { text: 'Custom Reports & SEO Tools', included: true },
        { text: 'Priority Support + Slack', included: true },
      ],
      cta: 'Get Started',
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      description: 'Custom solutions for large agencies with unlimited scale',
      icon: Crown,
      monthlyPrice: 29999,
      annualPrice: 24999,
      gradient: 'from-yellow-500 to-amber-600',
      features: [
        { text: 'Unlimited Clients', included: true },
        { text: 'Unlimited Team Members', included: true },
        { text: 'Unlimited Social Accounts', included: true },
        { text: 'Unlimited Posts', included: true },
        { text: '100,000 Emails/month', included: true },
        { text: 'Unlimited Storage', included: true },
        { text: '2,000 AI Credits (Fair Use)', included: true },
        { text: 'Unlimited CRM', included: true },
        { text: 'Unlimited Workflows', included: true },
        { text: 'Full White Label + Custom Domain', included: true },
        { text: 'API Access & Webhooks', included: true },
        { text: 'Dedicated Success Manager', included: true },
      ],
      cta: 'Contact Sales',
      isEnterprise: true,
    },
  ];

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN').format(price);
  };

  const handlePlanSelect = (planId: string, isEnterprise?: boolean) => {
    if (isEnterprise) {
      window.location.href = '/contact?plan=enterprise';
      return;
    }
    setSelectedPlan(planId);
    setShowEmailModal(true);
    setError(null);
  };

  const handleCheckout = async () => {
    if (!email || !selectedPlan) {
      setError('Please enter your email address');
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(selectedPlan);
    setError(null);

    try {
      // Create order
      const response = await fetch(`${API_BASE_URL}/api/checkout/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlan,
          billingCycle: isAnnual ? 'annual' : 'monthly',
          email,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        setError(data.error || 'Failed to create order');
        setLoading(null);
        return;
      }

      // Open Razorpay checkout
      const options = {
        key: RAZORPAY_KEY_ID || data.data.keyId,
        amount: data.data.amount,
        currency: data.data.currency,
        name: 'Iverton AI',
        description: `${data.data.planName} - ${data.data.billingCycle === 'annual' ? 'Annual' : 'Monthly'}`,
        order_id: data.data.orderId,
        prefill: {
          email: data.data.prefill.email,
          name: data.data.prefill.name,
          contact: data.data.prefill.contact,
        },
        notes: data.data.notes,
        theme: {
          color: '#7c3aed',
        },
        handler: async function (response: any) {
          // Verify payment
          try {
            const verifyResponse = await fetch(`${API_BASE_URL}/api/checkout/verify-payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planId: selectedPlan,
                billingCycle: isAnnual ? 'annual' : 'monthly',
                email,
              }),
            });

            const verifyData = await verifyResponse.json();

            if (verifyData.success) {
              // Redirect to registration page
              window.location.href = verifyData.data.redirectUrl;
            } else {
              setError(verifyData.error || 'Payment verification failed');
            }
          } catch (err) {
            setError('Payment verification failed. Please contact support.');
          }
          setLoading(null);
        },
        modal: {
          ondismiss: function () {
            setLoading(null);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err) {
      setError('Failed to initiate payment. Please try again.');
      setLoading(null);
    }
  };

  return (
    <section id="pricing" className="py-20 md:py-32 relative">
      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <h2 className="text-section-title mb-6 text-white">
            Simple, Transparent{' '}
            <span className="gradient-text">Pricing</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            Choose the perfect plan for your agency. All plans include a 14-day free trial
            with no credit card required.
          </p>
        </motion.div>

        {/* Billing Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex items-center justify-center space-x-4 mb-12"
        >
          <span className={`text-lg ${!isAnnual ? 'text-white font-semibold' : 'text-gray-400'}`}>
            Monthly
          </span>
          <button
            onClick={() => setIsAnnual(!isAnnual)}
            className={`relative w-16 h-8 rounded-full transition-colors duration-300 ${
              isAnnual ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-gray-600'
            }`}
          >
            <motion.div
              className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
              animate={{ x: isAnnual ? 32 : 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          </button>
          <span className={`text-lg ${isAnnual ? 'text-white font-semibold' : 'text-gray-400'}`}>
            Annual
          </span>
          {isAnnual && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-3 py-1 bg-green-500/20 text-green-400 text-sm font-semibold rounded-full border border-green-500/30"
            >
              Save 20%
            </motion.span>
          )}
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {pricingTiers.map((tier, index) => {
            const Icon = tier.icon;
            const price = isAnnual ? tier.annualPrice : tier.monthlyPrice;

            return (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                className={`relative card-premium flex flex-col ${
                  tier.popular ? 'ring-2 ring-purple-500 shadow-2xl shadow-purple-500/30' : ''
                }`}
              >
                {/* Popular Badge */}
                {tier.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className={`px-4 py-1 bg-gradient-to-r ${tier.gradient} text-white text-sm font-semibold rounded-full shadow-lg`}>
                      Most Popular
                    </div>
                  </div>
                )}

                {/* Plan Header */}
                <div className="text-center mb-6">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br ${tier.gradient} mb-4`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    {tier.name}
                  </h3>
                  <p className="text-gray-400 text-sm min-h-[40px]">
                    {tier.description}
                  </p>
                </div>

                {/* Price */}
                <div className="text-center mb-6">
                  <div className="flex items-baseline justify-center">
                    <span className="text-2xl font-bold text-gray-400">₹</span>
                    <motion.span
                      key={price}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-4xl font-bold text-white mx-1"
                    >
                      {formatPrice(price)}
                    </motion.span>
                    <span className="text-gray-400">/mo</span>
                  </div>
                  {isAnnual && (
                    <p className="text-sm text-gray-500 mt-1">
                      Billed annually (₹{formatPrice(price * 12)}/year)
                    </p>
                  )}
                </div>

                {/* Features List */}
                <ul className="space-y-3 mb-8 flex-grow">
                  {tier.features.map((feature, featureIndex) => (
                    <li
                      key={featureIndex}
                      className={`flex items-start space-x-3 ${
                        feature.included ? 'text-gray-300' : 'text-gray-500'
                      }`}
                    >
                      <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center mt-0.5 ${
                        feature.included
                          ? `bg-gradient-to-br ${tier.gradient}`
                          : 'bg-gray-700'
                      }`}>
                        {feature.included ? (
                          <Check className="w-3 h-3 text-white" />
                        ) : (
                          <X className="w-3 h-3 text-gray-500" />
                        )}
                      </div>
                      <span className="text-sm">{feature.text}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <button
                  onClick={() => handlePlanSelect(tier.id, tier.isEnterprise)}
                  disabled={loading === tier.id}
                  className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-300 text-center block mt-auto disabled:opacity-50 disabled:cursor-not-allowed ${
                    tier.popular
                      ? `bg-gradient-to-r ${tier.gradient} text-white hover:shadow-xl hover:shadow-purple-500/50 hover:scale-105`
                      : 'bg-transparent text-purple-300 border-2 border-purple-500/50 hover:bg-purple-500/10 hover:border-purple-500 hover:shadow-lg'
                  }`}
                >
                  {loading === tier.id ? (
                    <span className="flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Processing...
                    </span>
                  ) : (
                    tier.cta
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Email Modal */}
        {showEmailModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-purple-500/20 shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-white mb-2">
                Get Started with {pricingTiers.find(t => t.id === selectedPlan)?.name}
              </h3>
              <p className="text-gray-400 mb-6">
                Enter your email to continue to secure payment
              </p>

              {error && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@agency.com"
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckout()}
                />
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={() => {
                    setShowEmailModal(false);
                    setEmail('');
                    setError(null);
                  }}
                  className="flex-1 py-3 px-6 rounded-lg font-semibold text-gray-400 border border-gray-700 hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCheckout}
                  disabled={loading === selectedPlan}
                  className="flex-1 py-3 px-6 rounded-lg font-semibold bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:shadow-xl hover:shadow-purple-500/50 transition-all disabled:opacity-50"
                >
                  {loading === selectedPlan ? (
                    <span className="flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Loading...
                    </span>
                  ) : (
                    'Continue to Payment'
                  )}
                </button>
              </div>

              <p className="text-center text-xs text-gray-500 mt-4">
                Secure payment powered by Razorpay. By continuing, you agree to our Terms of Service.
              </p>
            </motion.div>
          </div>
        )}

        {/* Add-ons Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-16 text-center"
        >
          <h3 className="text-2xl font-bold text-white mb-4">
            Need More? Add-ons Available
          </h3>
          <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
            Boost your plan with additional resources. All add-ons are available for Growth plan and above.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              { name: 'AI Credits Boost', description: '+50 AI Credits', price: 499 },
              { name: 'AI Credits Pack', description: '+150 AI Credits', price: 1199 },
              { name: 'Extra Storage', description: '+50GB Storage', price: 999 },
            ].map((addon, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.4 + index * 0.1 }}
                className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/50 transition-colors"
              >
                <h4 className="font-semibold text-white mb-1">{addon.name}</h4>
                <p className="text-sm text-gray-400 mb-2">{addon.description}</p>
                <p className="text-lg font-bold gradient-text">₹{formatPrice(addon.price)}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Trust Indicators */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-16 text-center"
        >
          <div className="flex flex-wrap items-center justify-center gap-8 text-gray-400 text-sm">
            <div className="flex items-center space-x-2">
              <Check className="w-5 h-5 text-green-500" />
              <span>14-day Free Trial</span>
            </div>
            <div className="flex items-center space-x-2">
              <Check className="w-5 h-5 text-green-500" />
              <span>No Credit Card Required</span>
            </div>
            <div className="flex items-center space-x-2">
              <Check className="w-5 h-5 text-green-500" />
              <span>Cancel Anytime</span>
            </div>
            <div className="flex items-center space-x-2">
              <Check className="w-5 h-5 text-green-500" />
              <span>Indian Payment Methods</span>
            </div>
          </div>
        </motion.div>

        {/* FAQ Link */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="text-center mt-12"
        >
          <p className="text-gray-300">
            Have questions?{' '}
            <a
              href="/contact"
              className="text-purple-400 font-semibold hover:text-purple-300 transition-colors"
            >
              Contact our sales team
            </a>
            {' '}or{' '}
            <a
              href="#faq"
              className="text-purple-400 font-semibold hover:text-purple-300 transition-colors"
            >
              check our FAQ
            </a>
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default Pricing;
