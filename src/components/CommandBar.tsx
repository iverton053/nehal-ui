/**
 * CommandBar
 *
 * A Spotlight/Raycast-style command palette for quick navigation and actions.
 * Triggered by Cmd+K / Ctrl+K.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Command, ArrowRight, Clock, Star, Zap, FileText, Users, Target, Mail, BarChart3, Settings, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '../stores/navigationStore';
import { sidebarSections } from '../utils/constants';
import Icon from './Icon';

interface CommandBarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: string;
  section?: string;
  type: 'navigation' | 'action' | 'recent' | 'pinned';
  color?: string;
}

const CommandBar: React.FC<CommandBarProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { recentItems, pinnedItems, addToRecent } = useNavigationStore();

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Reset query and selection when closed
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Get all navigation items
  const allItems = useMemo(() => {
    const items: CommandItem[] = [];

    sidebarSections.forEach((section) => {
      section.items.forEach((item) => {
        // Handle submenu items
        if (item.isSubmenu && item.subItems) {
          item.subItems.forEach((subItem) => {
            items.push({
              id: subItem.id,
              label: subItem.label,
              description: `${section.label} > ${item.label}`,
              icon: subItem.icon,
              section: section.id,
              type: 'navigation',
              color: subItem.color,
            });
          });
        } else {
          items.push({
            id: item.id,
            label: item.label,
            description: section.label,
            icon: item.icon,
            section: section.id,
            type: 'navigation',
            color: item.color,
          });
        }
      });
    });

    // Add Notes (accessible via header icon, but searchable here)
    items.push({
      id: 'notes',
      label: 'Sticky Notes',
      description: 'Quick Notes (Header)',
      icon: 'StickyNote',
      section: 'tools',
      type: 'navigation',
      color: 'yellow',
    });

    return items;
  }, []);

  // Filter items based on query
  const filteredItems = useMemo(() => {
    if (!query.trim()) {
      return [];
    }

    const lowerQuery = query.toLowerCase();
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(lowerQuery) ||
        item.description?.toLowerCase().includes(lowerQuery)
    );
  }, [query, allItems]);

  // Quick actions
  const quickActions: CommandItem[] = [
    { id: 'new-campaign', label: 'New Campaign', icon: 'Target', type: 'action', description: 'Create ad campaign' },
    { id: 'new-contact', label: 'New Contact', icon: 'UserPlus', type: 'action', description: 'Add to CRM' },
    { id: 'new-task', label: 'New Task', icon: 'CheckSquare', type: 'action', description: 'Create task' },
    { id: 'new-email', label: 'New Email', icon: 'Mail', type: 'action', description: 'Draft email' },
  ];

  // Get all displayable items for keyboard navigation
  const displayableItems = useMemo(() => {
    if (query) {
      return filteredItems.slice(0, 6);
    }
    // When no query, show pinned + recent + quick actions
    const items: CommandItem[] = [];
    pinnedItems.slice(0, 3).forEach(item => {
      items.push({ ...item, type: 'pinned' as const });
    });
    recentItems.slice(0, 3).forEach(item => {
      items.push({ ...item, type: 'recent' as const });
    });
    quickActions.forEach(action => items.push(action));
    return items;
  }, [query, filteredItems, pinnedItems, recentItems, quickActions]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, displayableItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && displayableItems.length > 0) {
      e.preventDefault();
      handleSelect(displayableItems[selectedIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  // Handle item selection
  const handleSelect = (item: CommandItem) => {
    if (item.type === 'navigation' || item.type === 'recent' || item.type === 'pinned') {
      // Only call navigate - DashboardLayout will sync state from URL
      // DO NOT call setActiveSection here to prevent race condition/flickering
      navigate(`/dashboard/${item.id}`);
      addToRecent({ id: item.id, label: item.label, icon: item.icon });
    } else if (item.type === 'action') {
      // Handle quick actions
      const actionMap: Record<string, string> = {
        'new-campaign': 'campaigns',
        'new-contact': 'crm',
        'new-task': 'tasks',
        'new-email': 'email-marketing',
      };
      const section = actionMap[item.id];
      if (section) {
        // Only call navigate - DashboardLayout will sync state from URL
        navigate(`/dashboard/${section}`);
      }
    }
    onClose();
  };

  // Get color class for icon
  const getIconColor = (color?: string) => {
    const colorMap: Record<string, string> = {
      purple: 'text-purple-400',
      blue: 'text-blue-400',
      green: 'text-green-400',
      orange: 'text-orange-400',
      cyan: 'text-cyan-400',
      violet: 'text-violet-400',
      gray: 'text-gray-400',
    };
    return colorMap[color || 'purple'] || 'text-purple-400';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70]"
            onClick={onClose}
          />

          {/* Command Bar */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            className="fixed top-[15%] left-1/2 -translate-x-1/2 w-full max-w-xl z-[70]"
          >
            <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden">
              {/* Search Input */}
              <div className="flex items-center px-4 py-3 border-b border-gray-700">
                <Search className="w-5 h-5 text-gray-400 mr-3" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search or type a command..."
                  className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none text-lg"
                />
                <div className="flex items-center space-x-2">
                  <kbd className="px-2 py-1 text-xs text-gray-500 bg-gray-800 rounded border border-gray-700">
                    ESC
                  </kbd>
                  <button onClick={onClose} className="p-1 hover:bg-gray-700 rounded">
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              </div>

              {/* Results */}
              <div className="max-h-[400px] overflow-y-auto">
                {/* Search Results */}
                {query && filteredItems.length > 0 && (
                  <div className="p-2">
                    <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Results
                    </div>
                    {filteredItems.slice(0, 6).map((item, index) => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item)}
                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-colors group ${
                          selectedIndex === index ? 'bg-purple-600/20 border border-purple-500/30' : 'hover:bg-gray-800'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center ${getIconColor(item.color)}`}>
                          <Icon name={item.icon} className="w-4 h-4" />
                        </div>
                        <div className="flex-1 text-left">
                          <div className="text-white text-sm font-medium">{item.label}</div>
                          {item.description && (
                            <div className="text-gray-500 text-xs">{item.description}</div>
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                )}

                {/* No Results */}
                {query && filteredItems.length === 0 && (
                  <div className="p-8 text-center">
                    <Search className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">No results for "{query}"</p>
                  </div>
                )}

                {/* Default View (no query) */}
                {!query && (
                  <>
                    {/* Pinned Items */}
                    {pinnedItems.length > 0 && (
                      <div className="p-2 border-b border-gray-800">
                        <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center">
                          <Star className="w-3 h-3 mr-1.5 text-yellow-500" />
                          Pinned
                        </div>
                        {pinnedItems.slice(0, 3).map((item) => (
                          <button
                            key={item.id}
                            onClick={() => handleSelect({ ...item, type: 'pinned' })}
                            className="w-full flex items-center space-x-3 px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors"
                          >
                            <Icon name={item.icon} className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-300 text-sm">{item.label}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Recent Items */}
                    {recentItems.length > 0 && (
                      <div className="p-2 border-b border-gray-800">
                        <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center">
                          <Clock className="w-3 h-3 mr-1.5" />
                          Recent
                        </div>
                        {recentItems.slice(0, 3).map((item) => (
                          <button
                            key={item.id}
                            onClick={() => handleSelect({ ...item, type: 'recent' })}
                            className="w-full flex items-center space-x-3 px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors"
                          >
                            <Icon name={item.icon} className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-300 text-sm">{item.label}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Quick Actions */}
                    <div className="p-2">
                      <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center">
                        <Zap className="w-3 h-3 mr-1.5 text-purple-400" />
                        Quick Actions
                      </div>
                      {quickActions.map((action) => (
                        <button
                          key={action.id}
                          onClick={() => handleSelect(action)}
                          className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg hover:bg-gray-800 transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                            <Icon name={action.icon} className="w-4 h-4 text-purple-400" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-white text-sm font-medium">{action.label}</div>
                            {action.description && (
                              <div className="text-gray-500 text-xs">{action.description}</div>
                            )}
                          </div>
                          <ArrowRight className="w-4 h-4 text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-2 border-t border-gray-800 bg-gray-900/50">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center space-x-4">
                    <span className="flex items-center">
                      <kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-[10px] mr-1">↑↓</kbd>
                      Navigate
                    </span>
                    <span className="flex items-center">
                      <kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-[10px] mr-1">↵</kbd>
                      Select
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Command className="w-3 h-3 mr-1" />
                    <span>Command Bar</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CommandBar;
