import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';

/**
 * Testimonials Section
 * Displays client testimonials with ratings and company information
 */
const Testimonials = () => {
  const testimonials = [
    {
      name: 'Priya Sharma',
      role: 'Founder',
      company: 'SocialBuzz Agency',
      image: 'https://i.pravatar.cc/150?img=5',
      rating: 5,
      content:
        'Before Iverton, managing 15 social media clients was a nightmare. Now I handle 25+ clients with the same team. The content scheduler and AI caption generator alone save us 30 hours a week!',
    },
    {
      name: 'Rahul Verma',
      role: 'Agency Owner',
      company: 'GrowthMatrix Digital',
      image: 'https://i.pravatar.cc/150?img=12',
      rating: 5,
      content:
        "The white-label client portals are a game-changer. Our clients love checking their own dashboards, and it makes us look super professional. We've doubled our client retention since switching.",
    },
    {
      name: 'Anjali Patel',
      role: 'Creative Director',
      company: 'ContentCraft Studios',
      image: 'https://i.pravatar.cc/150?img=9',
      rating: 5,
      content:
        'The AI content generator understands our brand voices perfectly. We create a month\'s worth of social posts in an afternoon. Our clients are amazed at how quickly we deliver quality content.',
    },
    {
      name: 'Arjun Mehta',
      role: 'Operations Manager',
      company: 'MediaPulse Agency',
      image: 'https://i.pravatar.cc/150?img=13',
      rating: 5,
      content:
        'Managing approval workflows used to be chaos with endless email threads. Now clients approve content directly in their portal. Our revision cycles dropped from 5 days to 1 day!',
    },
    {
      name: 'Sneha Reddy',
      role: 'Founder & CEO',
      company: 'ViralWave Marketing',
      image: 'https://i.pravatar.cc/150?img=10',
      rating: 5,
      content:
        'The analytics and reporting features are incredible. We generate beautiful client reports in minutes instead of hours. Our clients finally understand the value we provide.',
    },
    {
      name: 'Vikram Singh',
      role: 'Account Director',
      company: 'Trendsetters Digital',
      image: 'https://i.pravatar.cc/150?img=14',
      rating: 5,
      content:
        'We went from spreadsheets and 10 different tools to just Iverton. Everything is in one place - scheduling, analytics, CRM, invoicing. Best decision for our growing agency!',
    },
  ];

  return (
    <section id="testimonials" className="py-20 md:py-32 relative">
      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-section-title mb-6 text-white">
            Loved by{' '}
            <span className="gradient-text">Agency Owners</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            See why social media agencies are switching to Iverton AI to manage their clients
            more efficiently and grow their business.
          </p>
        </motion.div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="card-premium relative"
            >
              {/* Quote Icon */}
              <div className="absolute top-6 right-6 text-purple-400/20">
                <Quote className="w-12 h-12" />
              </div>

              {/* Rating */}
              <div className="flex items-center space-x-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-5 h-5 text-yellow-400 fill-current"
                  />
                ))}
              </div>

              {/* Content */}
              <p className="text-gray-300 leading-relaxed mb-6 relative z-10">
                "{testimonial.content}"
              </p>

              {/* Author */}
              <div className="flex items-center space-x-4 pt-6 border-t border-purple-500/20">
                <img
                  src={testimonial.image}
                  alt={testimonial.name}
                  className="w-12 h-12 rounded-full ring-2 ring-purple-500/30"
                />
                <div>
                  <div className="font-semibold text-white">
                    {testimonial.name}
                  </div>
                  <div className="text-sm text-gray-400">
                    {testimonial.role}, {testimonial.company}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Premium Stats Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mt-20 bg-gradient-to-br from-purple-600 via-violet-600 to-indigo-600 rounded-3xl p-8 md:p-12 text-white shadow-2xl shadow-purple-500/30"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: '4.9/5', label: 'Average Rating' },
              { value: '500+', label: 'Agencies' },
              { value: '10K+', label: 'Clients Managed' },
              { value: '40hrs', label: 'Saved per Week' },
            ].map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <div className="text-3xl md:text-4xl font-bold mb-2">
                  {stat.value}
                </div>
                <div className="text-purple-100 text-sm md:text-base">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Testimonials;
