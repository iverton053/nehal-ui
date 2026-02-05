import React, { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import WizardProgress from './WizardProgress';

interface Step {
  id: string;
  label: string;
  description?: string;
}

interface GeneratorWizardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  steps: Step[];
  currentStep: number;
  onStepChange: (step: number) => void;
  onBack: () => void;
  onGenerate: () => void;
  isGenerating: boolean;
  canProceed: boolean;
  children: ReactNode;
}

const GeneratorWizard: React.FC<GeneratorWizardProps> = ({
  title,
  subtitle,
  icon,
  steps,
  currentStep,
  onStepChange,
  onBack,
  onGenerate,
  isGenerating,
  canProceed,
  children,
}) => {
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      onGenerate();
    } else {
      onStepChange(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (isFirstStep) {
      onBack();
    } else {
      onStepChange(currentStep - 1);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen p-6 lg:p-8"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all"
          >
            <X className="w-5 h-5 text-gray-400" />
          </motion.button>

          <div className="flex items-center gap-3">
            {icon}
            <div>
              <h1 className="text-xl font-bold text-white">{title}</h1>
              <p className="text-sm text-gray-400">{subtitle}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Progress */}
      <WizardProgress steps={steps} currentStep={currentStep} />

      {/* Content */}
      <div className="max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/10">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handlePrevious}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-gray-300 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isFirstStep ? 'Cancel' : 'Back'}</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: canProceed && !isGenerating ? 1.02 : 1 }}
            whileTap={{ scale: canProceed && !isGenerating ? 0.98 : 1 }}
            onClick={handleNext}
            disabled={!canProceed || isGenerating}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-all ${
              canProceed && !isGenerating
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/25'
                : 'bg-white/5 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Generating...</span>
              </>
            ) : isLastStep ? (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Content</span>
              </>
            ) : (
              <>
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default GeneratorWizard;
