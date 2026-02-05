import { motion } from 'framer-motion';
import {
  Users,
  Building2,
  Rocket,
  Target,
  TrendingUp,
  Award,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

/**
 * Use Cases Section
 * Showcases different agency types and use cases for the platform
 */
const UseCases = () => {
  const useCases = [
    {
      icon: Users,
      title: 'Small Agency (1-5 Clients)',
      description: 'Perfect for freelancers and boutique agencies just starting out.',
      color: 'from-purple-500 to-pink-500',
      benefits: [
        'Manage all clients in one place',
        'Automate content scheduling',
        'Professional client reports',
        'Save 20+ hours weekly',
      ],
      stats: 'Get started',
    },
    {
      icon: Building2,
      title: 'Growing Agency (5-20 Clients)',
      description: 'Scale your operations without scaling your team proportionally.',
      color: 'from-blue-500 to-cyan-500',
      benefits: [
        'White-label client portals',
        'Team collaboration tools',
        'Bulk content scheduling',
        'Advanced analytics',
      ],
      stats: '40+ hrs saved/week',
    },
    {
      icon: Rocket,
      title: 'Large Agency (20+ Clients)',
      description: 'Enterprise features for agencies managing high-volume accounts.',
      color: 'from-green-500 to-emerald-500',
      benefits: [
        'Unlimited client accounts',
        'Custom integrations',
        'Dedicated support',
        'SLA guarantees',
      ],
      stats: 'Enterprise ready',
    },
    {
      icon: Target,
      title: 'Performance Marketing',
      description: 'Track campaigns, optimize spend, and prove ROI to clients.',
      color: 'from-orange-500 to-red-500',
      benefits: [
        'Multi-platform ad management',
        'ROI tracking & reporting',
        'A/B testing automation',
        'Budget optimization',
      ],
      stats: '65% better ROI',
    },
    {
      icon: TrendingUp,
      title: 'Content Creation',
      description: 'Streamline content production from ideation to publishing.',
      color: 'from-indigo-500 to-purple-500',
      benefits: [
        'AI content generation',
        'Content calendar',
        'Approval workflows',
        'Multi-platform publishing',
      ],
      stats: '10x faster content',
    },
    {
      icon: Award,
      title: 'Full-Service Agency',
      description: 'Everything you need to run a complete social media agency.',
      color: 'from-teal-500 to-cyan-500',
      benefits: [
        'Complete CRM system',
        'Invoicing & payments',
        'Project management',
        'All-in-one solution',
      ],
      stats: 'All features included',
    },
  ];

  return (
    <section id="use-cases" className="py-20 md:py-32 bg-gradient-to-br from-gray-900 via-purple-900/50 to-gray-900 relative">
      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-16"
        >
          <h2 className="text-section-title mb-6 text-white">
            Built for{' '}
            <span className="gradient-text">Every Agency Size</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            Whether you're a solo freelancer or a 50-person agency, Iverton AI
            scales with your business and helps you manage more clients with less effort.
          </p>
        </motion.div>

        {/* Use Cases Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {useCases.map((useCase, index) => {
            const Icon = useCase.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                className="card-premium group relative overflow-hidden"
              >
                {/* Gradient overlay on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${useCase.color} opacity-0 group-hover:opacity-5 transition-opacity duration-500`} />

                <div className="relative">
                  {/* Icon and Title */}
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${useCase.color} p-3.5 flex items-center justify-center shadow-lg`}
                    >
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r ${useCase.color} text-white`}>
                      {useCase.stats}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-3">
                    {useCase.title}
                  </h3>

                  <p className="text-gray-300 mb-6 leading-relaxed">
                    {useCase.description}
                  </p>

                  {/* Benefits List */}
                  <ul className="space-y-2">
                    {useCase.benefits.map((benefit, benefitIndex) => (
                      <li
                        key={benefitIndex}
                        className="flex items-center space-x-2 text-sm text-gray-400"
                      >
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-purple-400" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mt-16"
        >
          <p className="text-gray-300 mb-6">
            No matter your agency size, we have the tools to help you grow.
          </p>
          <a
            href="https://dashboard.ivertonai.com"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex items-center space-x-2"
          >
            <span>Get Started</span>
            <ArrowRight className="w-5 h-5" />
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default UseCases;
