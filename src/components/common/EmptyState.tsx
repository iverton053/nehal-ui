import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import RippleButton from './RippleButton';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  variant?: 'default' | 'search' | 'analytics' | 'automation';
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
  variant = 'default'
}) => {
  const renderIllustration = () => {
    switch (variant) {
      case 'search':
        return (
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="relative w-24 h-24 mb-6"
          >
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20 border-2 border-purple-500/30" />
            <div className="absolute top-16 right-4 w-8 h-2 bg-gradient-to-r from-purple-500/40 to-indigo-500/40 rounded-full transform rotate-45" />
            <Icon className="absolute inset-0 m-auto w-10 h-10 text-purple-400" />
          </motion.div>
        );
      case 'analytics':
        return (
          <div className="relative w-32 h-32 mb-6 mx-auto">
            <motion.div className="flex items-end justify-center space-x-2 h-24">
              {[60, 40, 80, 50, 70].map((height, index) => (
                <motion.div
                  key={index}
                  animate={{ height: [`${height * 0.5}%`, `${height}%`, `${height * 0.5}%`] }}
                  transition={{ duration: 2, repeat: Infinity, delay: index * 0.2 }}
                  className="w-4 bg-gradient-to-t from-purple-600/40 to-purple-400/40 rounded-t border border-purple-500/30"
                />
              ))}
            </motion.div>
          </div>
        );
      case 'automation':
        return (
          <div className="relative w-24 h-24 mb-6 mx-auto">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              className="w-full h-full"
            >
              <div className="absolute inset-0 border-4 border-purple-500/30 border-t-purple-500 rounded-full" />
              <div className="absolute inset-4 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full" />
            </motion.div>
          </div>
        );
      case 'default':
      default:
        return (
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="w-20 h-20 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-full flex items-center justify-center mb-6 border-2 border-purple-500/30 shadow-lg shadow-purple-500/20"
          >
            <Icon className="w-10 h-10 text-purple-400" />
          </motion.div>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}
    >
      {renderIllustration()}

      <h3 className="text-2xl font-bold text-white mb-3">
        {title}
      </h3>

      <p className="text-gray-400 text-base max-w-md mb-8 leading-relaxed">
        {description}
      </p>

      {actionLabel && onAction && (
        <RippleButton onClick={onAction} variant="primary" size="md">
          {actionLabel}
        </RippleButton>
      )}
    </motion.div>
  );
};

export default EmptyState;