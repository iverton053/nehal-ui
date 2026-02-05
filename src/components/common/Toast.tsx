import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '../Icon';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
  onClose: (id: string) => void;
}

const Toast: React.FC<ToastProps> = ({ id, message, type, duration = 4000, onClose }) => {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);

      if (remaining === 0) {
        clearInterval(interval);
        onClose(id);
      }
    }, 16);

    return () => clearInterval(interval);
  }, [id, duration, onClose]);

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return {
          bg: 'bg-gradient-to-r from-green-600/90 to-emerald-600/90',
          border: 'border-green-500/50',
          icon: 'CheckCircle',
          progressBg: 'bg-green-400',
        };
      case 'error':
        return {
          bg: 'bg-gradient-to-r from-red-600/90 to-rose-600/90',
          border: 'border-red-500/50',
          icon: 'XCircle',
          progressBg: 'bg-red-400',
        };
      case 'warning':
        return {
          bg: 'bg-gradient-to-r from-yellow-600/90 to-amber-600/90',
          border: 'border-yellow-500/50',
          icon: 'AlertTriangle',
          progressBg: 'bg-yellow-400',
        };
      case 'info':
      default:
        return {
          bg: 'bg-gradient-to-r from-blue-600/90 to-indigo-600/90',
          border: 'border-blue-500/50',
          icon: 'Info',
          progressBg: 'bg-blue-400',
        };
    }
  };

  const styles = getTypeStyles();

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.95 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`${styles.bg} ${styles.border} border backdrop-blur-xl rounded-xl shadow-2xl overflow-hidden min-w-[320px] max-w-md`}
    >
      <div className="flex items-start p-4 space-x-3">
        <div className="flex-shrink-0 mt-0.5">
          <Icon name={styles.icon as any} className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-medium text-sm leading-relaxed">{message}</p>
        </div>
        <button
          onClick={() => onClose(id)}
          className="flex-shrink-0 text-white/80 hover:text-white transition-colors p-1 hover:bg-white/10 rounded-lg"
        >
          <Icon name="X" className="w-4 h-4" />
        </button>
      </div>
      {/* Progress Bar */}
      <div className="h-1 bg-black/20">
        <div
          className={`h-full ${styles.progressBg} transition-all duration-100 ease-linear`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  );
};

export default Toast;
