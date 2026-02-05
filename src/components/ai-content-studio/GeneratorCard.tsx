import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon, ChevronRight, Sparkles } from 'lucide-react';

interface GeneratorCardProps {
  id?: string;
  title: string;
  description: string;
  icon: LucideIcon;
  iconColor: string;
  usageCount: number;
  onClick: () => void;
  isPopular?: boolean;
}

const GeneratorCard: React.FC<GeneratorCardProps> = ({
  id: _id, // eslint-disable-line
  title,
  description,
  icon: Icon,
  iconColor,
  usageCount,
  onClick,
  isPopular = false,
}) => {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      className="relative w-full text-left group"
    >
      {/* Glow effect on hover */}
      <div className={`absolute inset-0 bg-gradient-to-r ${iconColor} opacity-0 group-hover:opacity-20 blur-xl rounded-2xl transition-opacity duration-500`} />

      {/* Card */}
      <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:border-white/20 transition-all duration-300 overflow-hidden">
        {/* Popular badge */}
        {isPopular && (
          <div className="absolute top-3 right-3">
            <div className="flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-full">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span className="text-xs font-medium text-amber-300">Popular</span>
            </div>
          </div>
        )}

        {/* Icon */}
        <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${iconColor} flex items-center justify-center mb-4 shadow-lg`}>
          <Icon className="w-7 h-7 text-white" />
        </div>

        {/* Content */}
        <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors">
          {title}
        </h3>
        <p className="text-sm text-gray-400 mb-4 line-clamp-2">
          {description}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-gray-500">
              {usageCount > 0 ? `${usageCount} created` : 'Ready to use'}
            </span>
          </div>

          <div className="flex items-center gap-1 text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-sm font-medium">Start</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>

        {/* Animated border gradient */}
        <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
          <div className="absolute inset-0 rounded-2xl border border-transparent bg-gradient-to-r from-purple-500/50 via-pink-500/50 to-purple-500/50 bg-clip-border" style={{ padding: '1px' }}>
            <div className="w-full h-full bg-gray-900/90 rounded-2xl" />
          </div>
        </div>
      </div>
    </motion.button>
  );
};

export default GeneratorCard;
