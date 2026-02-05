import React from 'react';
import { motion } from 'framer-motion';
import PropTypes from 'prop-types';
import Icon from '../Icon';
import { colorClasses } from '../../utils/constants';

const QuickStatsCard = ({ title, value, change, icon, color = "purple", isMobile = false }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.03, y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`glass-premium premium-shadow rounded-2xl ${isMobile ? 'p-4' : 'p-6'} hover-glow-border group cursor-pointer overflow-hidden`}
    >
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-indigo-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      <div className={`flex items-center justify-between ${isMobile ? 'mb-3' : 'mb-4'} relative z-10`}>
        <motion.div
          whileHover={{ rotate: [0, -10, 10, -10, 0], scale: 1.1 }}
          transition={{ duration: 0.5 }}
          className={`${isMobile ? 'p-2' : 'p-3'} rounded-xl border ${colorClasses[color]} bg-gradient-to-br from-${color}-500/10 to-${color}-600/10 shadow-lg`}
        >
          <Icon name={icon} className={`${isMobile ? 'w-5 h-5' : 'w-6 h-6'}`} />
        </motion.div>
        <motion.span
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className={`text-sm font-semibold px-3 py-1 rounded-full ${
            change > 0
              ? 'text-green-400 bg-green-500/10 border border-green-500/30'
              : 'text-red-400 bg-red-500/10 border border-red-500/30'
          }`}
        >
          {change > 0 ? '↗ +' : '↘ '}{Math.abs(change)}%
        </motion.span>
      </div>

      <div className="relative z-10">
        <h3 className="text-gray-400 text-sm font-medium mb-2 tracking-wide">{title}</h3>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className={`${isMobile ? 'text-2xl' : 'text-4xl'} font-bold text-white tracking-tight bg-clip-text`}
        >
          {value}
        </motion.p>
      </div>
    </motion.div>
  );
};

QuickStatsCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  change: PropTypes.number.isRequired,
  icon: PropTypes.string.isRequired,
  color: PropTypes.string,
  isMobile: PropTypes.bool,
};

export default React.memo(QuickStatsCard);