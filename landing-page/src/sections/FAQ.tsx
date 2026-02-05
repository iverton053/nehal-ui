import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { HelpCircle, ChevronDown, MessageCircle } from 'lucide-react';

/**
 * FAQ Section
 * Frequently Asked Questions with expandable answers
 */
const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: 'What is Iverton AI and how does it help my agency?',
      answer:
        'Iverton AI is an all-in-one platform built specifically for social media agencies. It helps you manage multiple clients from a single dashboard, automate content creation with AI, schedule posts across all major platforms, track analytics, generate professional reports, and communicate with clients through branded portals. Everything you need to run your agency efficiently.',
    },
    {
      question: 'How many clients can I manage with Iverton AI?',
      answer:
        'It depends on your plan. Our Starter plan supports up to 5 clients, Professional supports up to 25 clients, and Enterprise offers unlimited clients. Each client gets their own workspace, content calendar, analytics, and optional white-label portal access.',
    },
    {
      question: 'How does the AI content generation work for social media?',
      answer:
        'Our AI is trained specifically for social media content. Simply input your client\'s brand voice, target audience, and topic - the AI generates platform-optimized captions, hashtags, and post ideas. It works for Instagram, Facebook, LinkedIn, and Twitter. You can generate weeks of content in minutes and edit as needed.',
    },
    {
      question: 'Can my clients see their own dashboards?',
      answer:
        'Yes! With our white-label client portals, each client gets their own branded login where they can view their analytics, approve content, download reports, and communicate with your team. You control exactly what they can see and do. It\'s a huge time-saver and makes you look super professional.',
    },
    {
      question: 'What social media platforms do you support?',
      answer:
        'We support all major platforms: Instagram (posts, stories, reels), Facebook (pages, groups), LinkedIn (personal, company), Twitter/X, Pinterest, and YouTube. You can schedule content, view analytics, and manage engagement all from one dashboard.',
    },
    {
      question: 'How does the content approval workflow work?',
      answer:
        'You create content, then send it to clients for approval with one click. Clients can view, comment, request changes, or approve directly in their portal - no more messy email threads! You get notified instantly when they respond, and approved content automatically queues for publishing.',
    },
    {
      question: 'Can I generate reports for my clients?',
      answer:
        'Absolutely! Generate beautiful, branded reports in minutes. Choose from templates or build custom reports. Include analytics from all connected platforms, add your own commentary, and export as PDF or schedule automatic monthly reports. Clients can also view real-time dashboards in their portal.',
    },
    {
      question: 'How do I get started with Iverton AI?',
      answer:
        'Getting started is easy! Simply sign up for an account, and you\'ll have immediate access to your dashboard. Our onboarding process guides you through connecting your social media accounts, setting up your first client, and exploring all the features. If you need help, our support team is always available.',
    },
    {
      question: 'Can I import my existing clients and content calendars?',
      answer:
        'Yes! We support importing from CSV, Excel, and can connect with your existing tools. Migrate client data, content calendars, and historical analytics. Our support team helps with migration for larger agencies to ensure a smooth transition.',
    },
    {
      question: 'What if I need help or have questions?',
      answer:
        'All plans include email support with fast response times. Professional plans get priority support. Enterprise customers receive a dedicated account manager and 24/7 support. We also have extensive documentation, video tutorials, and a community of agency owners sharing tips.',
    },
  ];

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-20 md:py-32 relative">
      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-16"
        >
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-purple-600/20 border border-purple-500/30 text-purple-300 rounded-full text-sm font-medium mb-6">
            <HelpCircle className="w-4 h-4" />
            <span>Got Questions?</span>
          </div>
          <h2 className="text-section-title mb-6 text-white">
            Frequently Asked{' '}
            <span className="gradient-text">Questions</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            Everything you need to know about Iverton AI. Can't find what you're looking for?
            Our support team is here to help.
          </p>
        </motion.div>

        {/* FAQ List */}
        <div className="max-w-3xl mx-auto space-y-4">
          {faqs.map((faq, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="card-premium overflow-hidden"
            >
              <button
                onClick={() => toggleFAQ(index)}
                className="w-full flex items-center justify-between text-left p-6 focus:outline-none"
              >
                <span className="text-lg font-semibold text-white pr-4">
                  {faq.question}
                </span>
                <motion.div
                  animate={{ rotate: openIndex === index ? 180 : 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex-shrink-0"
                >
                  <ChevronDown className="w-5 h-5 text-purple-400" />
                </motion.div>
              </button>

              <AnimatePresence>
                {openIndex === index && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="px-6 pb-6 text-gray-300 leading-relaxed border-t border-purple-500/20 pt-4">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>

        {/* Contact CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mt-16"
        >
          <div className="inline-block card-premium max-w-xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 via-violet-600/20 to-indigo-600/20 blur-xl"></div>
            <div className="relative">
              <MessageCircle className="w-12 h-12 text-purple-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-3">
                Still have questions?
              </h3>
              <p className="text-gray-300 mb-6">
                Our friendly support team is available to help you get started.
              </p>
              <a
                href="mailto:support@ivertonai.com"
                className="btn-secondary inline-block"
              >
                Contact Support
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default FAQ;
