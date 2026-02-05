import { motion } from 'framer-motion';
import { UserPlus, LayoutDashboard, Rocket, ArrowRight } from 'lucide-react';

/**
 * How It Works Section
 * Explains the simple 3-step process for getting started with Iverton
 */
const HowItWorks = () => {
  const steps = [
    {
      number: '01',
      icon: UserPlus,
      title: 'Sign Up in Seconds',
      description:
        'Create your account with just an email. No credit card required. Get instant access to your personalized dashboard and start exploring our powerful features right away.',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      number: '02',
      icon: LayoutDashboard,
      title: 'Customize Your Dashboard',
      description:
        'Tailor your workspace to match your business needs. Connect your favorite tools, set up automation workflows, and configure analytics to track what matters most to you.',
      color: 'from-purple-500 to-pink-500',
    },
    {
      number: '03',
      icon: Rocket,
      title: 'Automate & Scale',
      description:
        'Launch your automated workflows and watch your productivity soar. Our AI handles the repetitive tasks while you focus on growing your business and making strategic decisions.',
      color: 'from-green-500 to-emerald-500',
    },
  ];

  return (
    <section id="how-it-works" className="py-20 md:py-32 relative">
      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-20"
        >
          <h2 className="text-section-title mb-6 text-white">
            Get Started in{' '}
            <span className="gradient-text">Three Simple Steps</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            From signup to full automation in minutes, not months. Our streamlined
            onboarding ensures you're up and running at lightning speed.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="max-w-6xl mx-auto">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isEven = index % 2 === 0;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: isEven ? -50 : 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                className="relative mb-16 last:mb-0"
              >
                <div className={`grid md:grid-cols-2 gap-8 md:gap-12 items-center ${!isEven ? 'md:flex-row-reverse' : ''}`}>
                  {/* Content Side */}
                  <div className={`${!isEven ? 'md:order-2' : ''}`}>
                    {/* Step Number */}
                    <motion.div
                      whileInView={{ scale: [0.8, 1.1, 1] }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: 0.2 + index * 0.2 }}
                      className="inline-block text-7xl md:text-8xl font-black gradient-text opacity-20 mb-4"
                    >
                      {step.number}
                    </motion.div>

                    <h3 className="text-3xl md:text-4xl font-bold text-white mb-4">
                      {step.title}
                    </h3>

                    <p className="text-lg text-gray-300 leading-relaxed mb-6">
                      {step.description}
                    </p>

                    {/* Icon (mobile only) */}
                    <div className="md:hidden">
                      <div
                        className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${step.color} p-5 flex items-center justify-center shadow-lg`}
                      >
                        <Icon className="w-10 h-10 text-white" />
                      </div>
                    </div>
                  </div>

                  {/* Visual Side (desktop only) */}
                  <div className={`hidden md:block ${!isEven ? 'md:order-1' : ''}`}>
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.3 }}
                      className="relative"
                    >
                      {/* Icon Container */}
                      <div className="relative z-10 mx-auto w-64 h-64 rounded-3xl bg-gray-800/60 backdrop-blur-md border border-purple-500/20 shadow-2xl p-12 flex items-center justify-center">
                        <div
                          className={`w-full h-full rounded-2xl bg-gradient-to-br ${step.color} p-12 flex items-center justify-center`}
                        >
                          <Icon className="w-full h-full text-white" />
                        </div>
                      </div>

                      {/* Glow effect */}
                      <div
                        className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${step.color} opacity-20 blur-3xl`}
                      />

                      {/* Decorative circles */}
                      <motion.div
                        animate={{
                          scale: [1, 1.1, 1],
                          opacity: [0.5, 0.3, 0.5],
                        }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className={`absolute -top-4 -right-4 w-24 h-24 rounded-full bg-gradient-to-br ${step.color} opacity-30 blur-xl`}
                      />
                      <motion.div
                        animate={{
                          scale: [1, 1.2, 1],
                          opacity: [0.3, 0.5, 0.3],
                        }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: 0.5,
                        }}
                        className={`absolute -bottom-4 -left-4 w-32 h-32 rounded-full bg-gradient-to-br ${step.color} opacity-20 blur-2xl`}
                      />
                    </motion.div>
                  </div>
                </div>

                {/* Connector Arrow (not on last item) */}
                {index < steps.length - 1 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.4 + index * 0.2 }}
                    className="hidden md:flex items-center justify-center my-8"
                  >
                    <ArrowRight className="w-8 h-8 text-primary-400" />
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mt-20"
        >
          <div className="inline-block card-premium max-w-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 via-violet-600/20 to-indigo-600/20 blur-xl"></div>
            <div className="relative">
              <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Ready to Get Started?
              </h3>
              <p className="text-gray-300 mb-6">
                Join thousands of businesses already automating with Iverton
              </p>
              <a
                href="https://dashboard.ivertonai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center space-x-2 glow-effect"
              >
                <span>Get Started Now</span>
                <ArrowRight className="w-5 h-5" />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HowItWorks;
