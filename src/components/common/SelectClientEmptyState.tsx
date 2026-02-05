import React from 'react';
import { motion } from 'framer-motion';
import { Users, Building2, MousePointerClick } from 'lucide-react';

type SectionType =
  | 'social-media'
  | 'email-marketing'
  | 'crm'
  | 'financial'
  | 'analytics'
  | 'website-analytics'
  | 'pipeline'
  | 'content'
  | 'default';

interface SelectClientEmptyStateProps {
  section?: SectionType;
  className?: string;
}

const sectionMessages: Record<SectionType, { title: string; description: string }> = {
  'social-media': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view and manage their social media accounts, posts, and analytics.'
  },
  'email-marketing': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view and manage their email campaigns, subscribers, and performance metrics.'
  },
  'crm': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view and manage their contacts, deals, and customer relationships.'
  },
  'financial': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view and manage their invoices, payments, and financial reports.'
  },
  'analytics': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view their website analytics, SEO performance, and competitor insights.'
  },
  'website-analytics': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view their Google Analytics data including traffic, user behavior, conversions, and performance metrics.'
  },
  'pipeline': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view and manage their sales pipeline and deal stages.'
  },
  'content': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view and manage their content approvals and brand assets.'
  },
  'default': {
    title: 'Select a Client',
    description: 'Choose a client from the dropdown above to view and manage their data.'
  }
};

const SelectClientEmptyState: React.FC<SelectClientEmptyStateProps> = ({
  section = 'default',
  className = ''
}) => {
  const { title, description } = sectionMessages[section];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`flex flex-col items-center justify-center py-20 px-6 text-center ${className}`}
    >
      {/* Animated Icon */}
      <motion.div
        animate={{
          scale: [1, 1.05, 1],
          rotate: [0, 2, -2, 0]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="relative mb-8"
      >
        {/* Background glow */}
        <div className="absolute inset-0 w-28 h-28 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-full blur-xl" />

        {/* Main icon container */}
        <div className="relative w-28 h-28 bg-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-full flex items-center justify-center border-2 border-purple-500/30 shadow-lg shadow-purple-500/10">
          <Building2 className="w-12 h-12 text-purple-400" />

          {/* Small users icon */}
          <motion.div
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute -bottom-1 -right-1 w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center border-2 border-slate-900"
          >
            <Users className="w-5 h-5 text-white" />
          </motion.div>
        </div>
      </motion.div>

      {/* Title */}
      <h3 className="text-2xl font-bold text-white mb-3">
        {title}
      </h3>

      {/* Description */}
      <p className="text-gray-400 text-base max-w-md mb-6 leading-relaxed">
        {description}
      </p>

      {/* Visual hint */}
      <motion.div
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="flex items-center gap-2 text-sm text-purple-400/70"
      >
        <MousePointerClick className="w-4 h-4" />
        <span>Use the client selector in the sidebar</span>
      </motion.div>
    </motion.div>
  );
};

export default SelectClientEmptyState;
