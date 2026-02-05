import { Monitor, MessageCircle, ListTodo, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

interface MobileRestrictionBannerProps {
  onNavigate: (section: string) => void;
  activeSection: string;
}

const MobileRestrictionBanner: React.FC<MobileRestrictionBannerProps> = ({
  onNavigate,
  activeSection
}) => {
  const mobileFeatures = [
    { id: 'communication', label: 'Messages', icon: MessageCircle, color: 'violet' },
    { id: 'tasks', label: 'Tasks', icon: ListTodo, color: 'blue' },
    { id: 'settings', label: 'Settings', icon: Settings, color: 'gray' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border border-purple-500/30 rounded-xl p-4 mb-4"
    >
      <div className="flex items-center gap-2 mb-3">
        <Monitor className="w-4 h-4 text-purple-400" />
        <span className="text-sm text-purple-300">
          Full dashboard available on desktop
        </span>
      </div>

      <div className="flex gap-2">
        {mobileFeatures.map((feature) => {
          const Icon = feature.icon;
          const isActive = activeSection === feature.id;

          return (
            <motion.button
              key={feature.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate(feature.id)}
              className={`flex-1 flex flex-col items-center gap-1 p-3 rounded-lg transition-all ${
                isActive
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-800/50 text-gray-400 hover:bg-gray-700/50 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs font-medium">{feature.label}</span>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
};

export default MobileRestrictionBanner;
