import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, Coins, Zap } from 'lucide-react';

interface StudioHeaderProps {
  onBack: () => void;
  credits?: number;
  totalGenerations?: number;
}

const StudioHeader: React.FC<StudioHeaderProps> = ({
  onBack,
  credits = 0,
  totalGenerations = 0,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between mb-8"
    >
      {/* Left: Back button + Title */}
      <div className="flex items-center gap-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onBack}
          className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all"
        >
          <ArrowLeft className="w-5 h-5 text-gray-400" />
        </motion.button>

        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/25">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900 flex items-center justify-center">
              <Zap className="w-2.5 h-2.5 text-white" />
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-white">AI Content Studio</h1>
            <p className="text-sm text-gray-400">Powered by advanced AI models</p>
          </div>
        </div>
      </div>

      {/* Right: Stats */}
      <div className="flex items-center gap-4">
        {/* Total Generations */}
        <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl">
          <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500">Total Generated</p>
            <p className="text-sm font-semibold text-white">{totalGenerations.toLocaleString()}</p>
          </div>
        </div>

        {/* Credits */}
        <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-xl">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
            <Coins className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <p className="text-xs text-amber-300/70">AI Credits</p>
            <p className="text-sm font-semibold text-amber-300">{credits.toLocaleString()}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default StudioHeader;
