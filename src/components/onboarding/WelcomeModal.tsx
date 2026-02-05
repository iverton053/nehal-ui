/**
 * WelcomeModal - Strategic Onboarding Modal
 *
 * Designed to introduce the dashboard layout strategically, especially
 * highlighting that many sidebar items are below the fold and require scrolling.
 * Shows a visual navigation map so users understand the full structure.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Rocket,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Play,
  Command,
  ChevronDown,
  Home,
  Megaphone,
  Briefcase,
  PenTool,
  LineChart,
  LayoutGrid,
  Settings,
  Target,
  Mail,
  Hash,
  Search,
  UserCheck,
  Users2,
  Wand2,
  BarChart3,
  KanbanSquare,
  MessageCircle,
  BookOpen,
  Zap,
  MousePointer2,
  Keyboard
} from 'lucide-react';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  planName?: string;
  onAddClient?: () => void;
  onTakeTour?: () => void;
}

// Navigation structure matching the sidebar
const navigationSections = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: Home,
    color: 'purple',
    items: ['Overview', 'Workflow Hub'],
    visible: true, // Always visible at top
  },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: Megaphone,
    color: 'blue',
    items: ['Ad Campaigns', 'Email Marketing', 'Social Media', 'SEO Tools'],
    visible: true, // Typically visible
  },
  {
    id: 'business',
    label: 'Business & CRM',
    icon: Briefcase,
    color: 'green',
    items: ['CRM', 'Client Onboarding', 'Client Portals', 'Financial', 'Team', 'Time Tracking'],
    visible: 'partial', // May need scrolling
  },
  {
    id: 'content',
    label: 'Content Studio',
    icon: Wand2,
    color: 'orange',
    items: ['AI Generators', 'Content Approval', 'File Manager', 'Brand Assets', 'Knowledge Base'],
    visible: false, // Usually below fold
  },
  {
    id: 'insights',
    label: 'Insights & Reports',
    icon: LineChart,
    color: 'cyan',
    items: ['Analytics', 'Reports', 'Predictive Analytics'],
    visible: false, // Usually below fold
  },
  {
    id: 'workspace',
    label: 'Workspace',
    icon: LayoutGrid,
    color: 'violet',
    items: ['Task Management', 'Communication', 'Integrations'],
    visible: false, // Usually below fold
  },
  {
    id: 'system',
    label: 'System',
    icon: Settings,
    color: 'gray',
    items: ['History', 'Settings'],
    visible: false, // At bottom
  },
];

const quickAccessFeatures = [
  {
    icon: Command,
    label: 'Command Bar',
    shortcut: '⌘K',
    description: 'Quick access to any feature',
  },
  {
    icon: Sparkles,
    label: 'AI Assist',
    shortcut: 'Always On',
    description: 'Get help & insights anytime',
  },
  {
    icon: Search,
    label: 'Search',
    shortcut: 'In Sidebar',
    description: 'Find navigation items fast',
  },
];

const colorMap: Record<string, string> = {
  purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  green: 'bg-green-500/20 text-green-400 border-green-500/30',
  orange: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  cyan: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  violet: 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  gray: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  onClose,
  userName = 'there',
  planName = 'your plan',
  onAddClient,
  onTakeTour,
}) => {
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < 2) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem('iverton_welcome_seen', 'true');
    onClose();
    if (onTakeTour) {
      onTakeTour();
    }
  };

  const handleSkip = () => {
    localStorage.setItem('iverton_welcome_seen', 'true');
    onClose();
  };

  if (!isOpen) return null;

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return <WelcomeStep userName={userName} planName={planName} />;
      case 1:
        return <NavigationMapStep />;
      case 2:
        return <QuickAccessStep />;
      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        onClick={handleSkip}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl shadow-2xl border border-gray-700/50"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <button
            onClick={handleSkip}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Step Progress */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center space-x-2">
            {[0, 1, 2].map((step) => (
              <div
                key={step}
                className={`w-2 h-2 rounded-full transition-colors ${
                  step === currentStep
                    ? 'bg-purple-500'
                    : step < currentStep
                    ? 'bg-purple-400'
                    : 'bg-gray-600'
                }`}
              />
            ))}
          </div>

          {/* Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="px-6 pb-6 flex items-center justify-between">
            <button
              onClick={handleSkip}
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Skip intro
            </button>

            <div className="flex items-center space-x-3">
              {currentStep > 0 && (
                <button
                  onClick={handlePrevious}
                  className="flex items-center space-x-2 px-4 py-2 text-gray-300 hover:text-white bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              )}
              <button
                onClick={handleNext}
                className="flex items-center space-x-2 px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium rounded-lg transition-all hover:scale-[1.02]"
              >
                <span>{currentStep === 2 ? 'Start Tour' : 'Next'}</span>
                {currentStep === 2 ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Step 1: Welcome
const WelcomeStep: React.FC<{ userName: string; planName: string }> = ({ userName, planName }) => (
  <div className="px-6 pt-12 pb-6">
    {/* Header with Animation */}
    <div className="text-center mb-8">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', delay: 0.2 }}
        className="mx-auto w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-purple-500/30"
      >
        <Rocket className="w-8 h-8 text-white" />
      </motion.div>

      <motion.h1
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-3xl font-bold text-white mb-2"
      >
        Welcome to Iverton AI, {userName}!
      </motion.h1>

      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="text-gray-400 text-lg"
      >
        Your all-in-one marketing automation dashboard
      </motion.p>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-2 inline-flex items-center px-3 py-1 bg-purple-500/20 rounded-full"
      >
        <Sparkles className="w-4 h-4 text-purple-400 mr-2" />
        <span className="text-purple-300 text-sm font-medium">{planName}</span>
      </motion.div>
    </div>

    {/* Quick Stats */}
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.6 }}
      className="grid grid-cols-3 gap-4 mb-6"
    >
      <div className="text-center p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
        <div className="text-3xl font-bold text-purple-400 mb-1">7</div>
        <div className="text-xs text-gray-400">Navigation Sections</div>
      </div>
      <div className="text-center p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
        <div className="text-3xl font-bold text-blue-400 mb-1">30+</div>
        <div className="text-xs text-gray-400">Features & Tools</div>
      </div>
      <div className="text-center p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
        <div className="text-3xl font-bold text-green-400 mb-1">AI</div>
        <div className="text-xs text-gray-400">Powered Assistant</div>
      </div>
    </motion.div>

    {/* Important Notice */}
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.7 }}
      className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl"
    >
      <div className="flex items-start space-x-3">
        <div className="p-2 bg-blue-500/20 rounded-lg">
          <MousePointer2 className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h3 className="text-white font-medium mb-1">Navigation Tip</h3>
          <p className="text-gray-400 text-sm">
            The sidebar contains <span className="text-blue-400 font-medium">7 sections</span> with
            many features. Some sections are below the visible area -
            <span className="text-blue-400 font-medium"> scroll down</span> in the sidebar to see
            Content Studio, Insights, Workspace, and Settings.
          </p>
        </div>
      </div>
    </motion.div>
  </div>
);

// Step 2: Navigation Map
const NavigationMapStep: React.FC = () => (
  <div className="px-6 pt-12 pb-6">
    <div className="text-center mb-6">
      <h2 className="text-2xl font-bold text-white mb-2">Your Navigation Map</h2>
      <p className="text-gray-400">
        Here's everything in your sidebar. <span className="text-yellow-400">Scroll down</span> in the sidebar to access all sections.
      </p>
    </div>

    {/* Visual Navigation Map */}
    <div className="relative">
      {/* Scroll Indicator */}
      <div className="absolute -left-2 top-[140px] bottom-[80px] w-1 bg-gradient-to-b from-transparent via-yellow-500/50 to-transparent rounded-full">
        <motion.div
          animate={{ y: [0, 20, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute left-1/2 top-1/2 -translate-x-1/2"
        >
          <ChevronDown className="w-4 h-4 text-yellow-400" />
        </motion.div>
      </div>
      <div className="absolute -left-8 top-[80px] text-xs text-gray-500 -rotate-90 origin-center whitespace-nowrap">
        Scroll to see more
      </div>

      <div className="space-y-2 ml-4">
        {navigationSections.map((section, index) => {
          const IconComponent = section.icon;
          const isVisible = section.visible === true;
          const isPartial = section.visible === 'partial';

          return (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 * index }}
              className={`flex items-center space-x-3 p-3 rounded-xl border transition-all ${
                colorMap[section.color]
              } ${!isVisible && !isPartial ? 'opacity-60' : ''}`}
            >
              <div className={`p-2 rounded-lg ${colorMap[section.color]}`}>
                <IconComponent className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="font-medium text-white">{section.label}</span>
                  {isVisible && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-green-500/20 text-green-400 rounded">
                      VISIBLE
                    </span>
                  )}
                  {isPartial && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-yellow-500/20 text-yellow-400 rounded">
                      SCROLL
                    </span>
                  )}
                  {!isVisible && !isPartial && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-gray-500/20 text-gray-400 rounded">
                      BELOW FOLD
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  {section.items.join(' • ')}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>

    {/* Tip */}
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.8 }}
      className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg flex items-center space-x-3"
    >
      <ChevronDown className="w-5 h-5 text-yellow-400 animate-bounce" />
      <span className="text-sm text-yellow-300">
        Tip: Scroll the sidebar to access Content Studio, Insights, Workspace & Settings
      </span>
    </motion.div>
  </div>
);

// Step 3: Quick Access
const QuickAccessStep: React.FC = () => (
  <div className="px-6 pt-12 pb-6">
    <div className="text-center mb-6">
      <h2 className="text-2xl font-bold text-white mb-2">Quick Ways to Navigate</h2>
      <p className="text-gray-400">
        Use these shortcuts to find any feature instantly
      </p>
    </div>

    {/* Quick Access Features */}
    <div className="space-y-4 mb-6">
      {quickAccessFeatures.map((feature, index) => {
        const IconComponent = feature.icon;
        return (
          <motion.div
            key={feature.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 * index }}
            className="flex items-center space-x-4 p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 hover:border-purple-500/30 transition-colors"
          >
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <IconComponent className="w-6 h-6 text-purple-400" />
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <span className="font-medium text-white">{feature.label}</span>
                <span className="px-2 py-0.5 text-xs bg-gray-700 text-gray-300 rounded font-mono">
                  {feature.shortcut}
                </span>
              </div>
              <p className="text-sm text-gray-400">{feature.description}</p>
            </div>
          </motion.div>
        );
      })}
    </div>

    {/* Keyboard Shortcut Highlight */}
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.8 }}
      className="p-6 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-2xl border border-purple-500/30 text-center"
    >
      <div className="flex items-center justify-center space-x-3 mb-3">
        <Keyboard className="w-8 h-8 text-purple-400" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">
        Pro Tip: Press <kbd className="px-2 py-1 bg-gray-700 rounded text-purple-300 font-mono">⌘K</kbd> or{' '}
        <kbd className="px-2 py-1 bg-gray-700 rounded text-purple-300 font-mono">Ctrl+K</kbd>
      </h3>
      <p className="text-gray-400 text-sm">
        Open the Command Bar to instantly search and navigate to any feature,
        without scrolling through the sidebar.
      </p>
    </motion.div>

    {/* Ready Message */}
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1 }}
      className="mt-6 text-center"
    >
      <div className="inline-flex items-center space-x-2 px-4 py-2 bg-green-500/10 border border-green-500/30 rounded-full">
        <Zap className="w-4 h-4 text-green-400" />
        <span className="text-green-400 text-sm font-medium">Ready to explore? Let's take a quick tour!</span>
      </div>
    </motion.div>
  </div>
);

export default WelcomeModal;
