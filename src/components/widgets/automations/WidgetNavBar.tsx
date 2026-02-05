import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '../../Icon';
import { WIDGET_REGISTRY } from './WidgetArea';

export interface WidgetCategory {
  id: string;
  title: string;
  icon: string;
  color: string;
}

export const CATEGORIES: WidgetCategory[] = [
  { id: 'seo', title: 'SEO Tools', icon: 'Search', color: 'bg-green-600' },
  { id: 'analytics', title: 'Analytics', icon: 'BarChart3', color: 'bg-blue-600' },
  { id: 'social', title: 'Social Media', icon: 'Share2', color: 'bg-pink-600' },
  { id: 'ai', title: 'AI Tools', icon: 'Brain', color: 'bg-purple-600' },
  { id: 'system', title: 'System', icon: 'Settings', color: 'bg-orange-600' }
];

interface WidgetNavBarProps {
  onAddWidget: (widgetId: string) => void;
  onAddAllWidgets?: (widgetIds: string[]) => void;
  onCloseAllWidgets?: () => void;
  activeWidgets: string[];
}

const WidgetNavBar: React.FC<WidgetNavBarProps> = ({
  onAddWidget,
  onAddAllWidgets,
  onCloseAllWidgets,
  activeWidgets
}) => {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [showAllWidgets, setShowAllWidgets] = useState(false);
  const [hoveredWidget, setHoveredWidget] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleCategoryHover = (categoryId: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveCategory(categoryId);
    setShowAllWidgets(false);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setActiveCategory(null);
      setShowAllWidgets(false);
    }, 150);
  };

  const handleDropdownEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  const handleAllWidgetsClick = () => {
    setShowAllWidgets(!showAllWidgets);
    setActiveCategory(null);
  };

  const handleWidgetSelect = (widgetId: string) => {
    onAddWidget(widgetId);
    setActiveCategory(null);
    setShowAllWidgets(false);
  };

  const handleAddAllWidgets = (categoryId: string) => {
    if (!onAddAllWidgets) return;
    const widgets = WIDGET_REGISTRY.filter(w => w.category === categoryId);
    onAddAllWidgets(widgets.map(w => w.id));
    setActiveCategory(null);
  };

  const getWidgetsByCategory = (categoryId: string) => {
    return WIDGET_REGISTRY.filter(w => w.category === categoryId);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <div className="relative">
      {/* Horizontal Navigation Bar */}
      <div className="glass-effect premium-shadow premium-glow rounded-2xl p-2 border border-purple-500/20">
        <div className="flex items-center space-x-2">
          {/* All Widgets Button */}
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleAllWidgetsClick}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 relative overflow-hidden ${
              showAllWidgets
                ? 'bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-lg shadow-purple-600/25'
                : 'text-gray-300 hover:text-white hover:bg-purple-600/10 border border-gray-700/50 hover:border-purple-500/30'
            }`}
          >
            <div className="flex items-center space-x-2 relative z-10">
              <Icon name="Grid3X3" className="w-4 h-4" />
              <span>All Widgets</span>
              <div className="text-xs bg-white/20 text-white px-2 py-1 rounded-full">
                {WIDGET_REGISTRY.length}
              </div>
            </div>
          </motion.button>

          {/* Separator */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-purple-500/30 to-transparent" />

          {/* Category Buttons */}
          {CATEGORIES.map((category) => {
            const widgetCount = getWidgetsByCategory(category.id).length;
            return (
              <motion.button
                key={category.id}
                whileHover={{ scale: 1.02, y: -1 }}
                onMouseEnter={() => {
                  handleCategoryHover(category.id);
                  setHoveredCategory(category.id);
                }}
                onMouseLeave={() => {
                  handleMouseLeave();
                  setHoveredCategory(null);
                }}
                className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 relative overflow-hidden border ${
                  activeCategory === category.id
                    ? `${category.color} text-white shadow-lg border-purple-500/30`
                    : 'text-gray-300 hover:text-white hover:bg-purple-600/10 border-gray-700/50 hover:border-purple-500/30'
                }`}
              >
                <div className="flex items-center space-x-2 relative z-10">
                  <div className={`p-1.5 rounded-lg ${hoveredCategory === category.id ? 'bg-white/20' : 'bg-transparent'} transition-all duration-300`}>
                    <Icon name={category.icon} className="w-4 h-4" />
                  </div>
                  <span className="hidden sm:inline">{category.title}</span>
                  <div className="text-xs bg-white/20 text-white px-2 py-1 rounded-full font-semibold">
                    {widgetCount}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Close All Button */}
      {onCloseAllWidgets && activeWidgets.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-4 flex justify-end"
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onCloseAllWidgets}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-700/40 hover:bg-gray-600/50 text-gray-300 hover:text-white font-medium rounded-lg transition-all duration-300 border border-gray-600/30 hover:border-gray-500/50 text-sm"
          >
            <Icon name="X" className="w-4 h-4" />
            <span>Close All</span>
          </motion.button>
        </motion.div>
      )}

      {/* Dropdown Content */}
      <AnimatePresence>
        {(activeCategory || showAllWidgets) && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            onMouseEnter={handleDropdownEnter}
            onMouseLeave={handleMouseLeave}
            className="absolute top-full left-0 right-0 mt-4 z-50"
          >
            <div className="glass-effect premium-shadow premium-glow rounded-2xl border border-purple-500/20 overflow-hidden backdrop-blur-xl">
              {showAllWidgets ? (
                /* All Widgets View */
                <div className="p-8">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-2xl font-bold text-white mb-2 flex items-center space-x-3">
                        <div className="p-2 bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl">
                          <Icon name="Grid3X3" className="w-6 h-6 text-white" />
                        </div>
                        <span>All Available Widgets</span>
                      </h3>
                      <p className="text-gray-400">Choose from {WIDGET_REGISTRY.length} powerful automation widgets</p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setShowAllWidgets(false)}
                      className="p-3 text-gray-400 hover:text-white hover:bg-purple-600/20 rounded-xl transition-all duration-300 border border-gray-700/50 hover:border-purple-500/50"
                    >
                      <Icon name="X" className="w-5 h-5" />
                    </motion.button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-h-[500px] overflow-y-auto custom-scrollbar">
                    {WIDGET_REGISTRY.map((widget, index) => {
                      const category = CATEGORIES.find(c => c.id === widget.category);
                      const isActive = activeWidgets.includes(widget.id);
                      return (
                        <motion.div
                          key={widget.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.03 }}
                          whileHover={{ scale: 1.02, y: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onMouseEnter={() => setHoveredWidget(widget.id)}
                          onMouseLeave={() => setHoveredWidget(null)}
                          onClick={() => handleWidgetSelect(widget.id)}
                          className={`glass-effect premium-shadow rounded-2xl p-6 border cursor-pointer transition-all duration-300 group ${
                            isActive ? 'border-green-500/40 bg-green-600/10' : 'border-purple-500/20 hover:border-purple-400/40'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className={`p-3 rounded-xl ${category?.color}/20 flex-shrink-0 group-hover:scale-110 transition-all duration-300`}>
                              <Icon name={widget.icon} className="w-6 h-6 text-white" />
                            </div>
                            {isActive ? (
                              <div className="flex items-center gap-1 px-2 py-1 bg-green-600/20 rounded-lg">
                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                <span className="text-xs text-green-400">Active</span>
                              </div>
                            ) : hoveredWidget === widget.id ? (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="p-2 bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl"
                              >
                                <Icon name="Plus" className="w-5 h-5 text-white" />
                              </motion.div>
                            ) : null}
                          </div>

                          <div className="space-y-2">
                            <h4 className="font-bold text-white text-lg group-hover:text-purple-300 transition-colors">
                              {widget.name}
                            </h4>
                            <p className="text-gray-400 text-sm">{widget.description}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ) : activeCategory && (
                /* Category-specific View */
                (() => {
                  const category = CATEGORIES.find(c => c.id === activeCategory);
                  const widgets = getWidgetsByCategory(activeCategory);

                  return (
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2.5 rounded-lg ${category?.color}/20`}>
                            <Icon name={category?.icon || 'Grid3X3'} className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-white">{category?.title}</h3>
                            <span className="text-xs bg-purple-600/10 text-purple-300 px-2 py-1 rounded-full border border-purple-500/20">
                              {widgets.length} widgets
                            </span>
                          </div>
                        </div>
                        {onAddAllWidgets && (
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleAddAllWidgets(activeCategory)}
                            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white font-medium rounded-lg transition-all text-sm"
                          >
                            <Icon name="Plus" className="w-4 h-4" />
                            <span>Add All</span>
                          </motion.button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-64 overflow-y-auto custom-scrollbar">
                        {widgets.map((widget, index) => {
                          const isActive = activeWidgets.includes(widget.id);
                          return (
                            <motion.div
                              key={widget.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleWidgetSelect(widget.id)}
                              className={`glass-effect rounded-lg p-3 border cursor-pointer transition-all duration-200 group ${
                                isActive ? 'border-green-500/40 bg-green-600/10' : 'border-purple-500/20 hover:border-purple-400/40'
                              }`}
                            >
                              <div className="flex items-center space-x-2 mb-2">
                                <div className={`p-1.5 rounded ${category?.color}/20 flex-shrink-0`}>
                                  <Icon name={widget.icon} className="w-4 h-4 text-white" />
                                </div>
                                <h4 className="font-medium text-white text-sm leading-tight group-hover:text-purple-300 transition-colors">
                                  {widget.name}
                                </h4>
                              </div>
                              <p className="text-xs text-gray-500">{widget.description}</p>
                              {isActive && (
                                <div className="flex items-center gap-1 mt-2">
                                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                  <span className="text-xs text-green-400">Active</span>
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(15, 15, 35, 0.8); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: linear-gradient(135deg, #7c3aed, #a855f7); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: linear-gradient(135deg, #8b5cf6, #c084fc); }
      `}</style>
    </div>
  );
};

export default WidgetNavBar;
