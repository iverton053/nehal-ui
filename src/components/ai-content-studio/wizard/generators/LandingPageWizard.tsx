import React from 'react';
import { motion } from 'framer-motion';
import { Layout, ArrowLeft } from 'lucide-react';

interface LandingPageWizardProps {
  onBack: () => void;
  onComplete: () => void;
}

// Placeholder - Full implementation coming soon
const LandingPageWizard: React.FC<LandingPageWizardProps> = ({ onBack, onComplete: _onComplete }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen p-6 lg:p-8"
    >
      <div className="max-w-2xl mx-auto text-center py-20">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center mx-auto mb-6">
          <Layout className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-4">Landing Page Copy Generator</h1>
        <p className="text-gray-400 mb-8">
          Create high-converting landing page copy with CRO principles.
          <br />
          Full wizard experience coming soon!
        </p>
        <div className="flex justify-center gap-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onBack}
            className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-gray-300 hover:bg-white/10 transition-all flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Studio
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default LandingPageWizard;
