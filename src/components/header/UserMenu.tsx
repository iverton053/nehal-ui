/**
 * UserMenu
 *
 * Enhanced user profile dropdown menu with profile, settings, status, quick search, and logout options.
 */

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown,
  Keyboard,
  Search,
  Bell,
  Check,
  Circle,
  CreditCard,
  FileText,
  ExternalLink
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCustomAuthStore } from '../../stores/customAuthStore';
import { useSettingsStore } from '../../stores/settingsStore';

type ActivityStatus = 'online' | 'away' | 'busy' | 'offline';

interface UserMenuProps {
  isMobile?: boolean;
}

const statusConfig: Record<ActivityStatus, { color: string; label: string; bgColor: string }> = {
  online: { color: 'bg-green-500', label: 'Online', bgColor: 'bg-green-500/20' },
  away: { color: 'bg-yellow-500', label: 'Away', bgColor: 'bg-yellow-500/20' },
  busy: { color: 'bg-red-500', label: 'Busy', bgColor: 'bg-red-500/20' },
  offline: { color: 'bg-gray-500', label: 'Offline', bgColor: 'bg-gray-500/20' },
};

const UserMenu: React.FC<UserMenuProps> = ({ isMobile = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [activityStatus, setActivityStatus] = useState<ActivityStatus>('online');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, right: 0 });
  const navigate = useNavigate();
  const { user, signOut, getUserDisplayName } = useCustomAuthStore();
  const { settings, updateSettings } = useSettingsStore();

  // Update dropdown position when opening
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right
      });
    }
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleNavigate = (section: string) => {
    // Only call navigate - DashboardLayout will sync state from URL
    // DO NOT call setActiveSection here to prevent race condition/flickering
    navigate(`/dashboard/${section}`);
    setIsOpen(false);
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
    navigate('/login');
    setIsOpen(false);
  };

  const displayName = getUserDisplayName();
  const initials = displayName ? displayName.charAt(0).toUpperCase() : 'U';
  const userRole = user?.role || 'user';
  const currentStatus = statusConfig[activityStatus];

  // Detect OS for keyboard shortcut display
  const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;

  const handleStatusChange = (status: ActivityStatus) => {
    setActivityStatus(status);
    setShowStatusMenu(false);
  };

  const dropdown = isOpen ? createPortal(
    <AnimatePresence>
      <motion.div
        ref={dropdownRef}
        initial={{ opacity: 0, y: -10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="fixed w-72 bg-gray-800/95 backdrop-blur-xl border border-gray-700 rounded-xl shadow-2xl overflow-hidden z-[100]"
        style={{ top: dropdownPosition.top, right: dropdownPosition.right }}
      >
        {/* User Info Header */}
        <div className="px-4 py-3 border-b border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">{initials}</span>
              </div>
              {/* Status indicator on avatar */}
              <div className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 ${currentStatus.color} rounded-full border-2 border-gray-800`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-white font-medium truncate">{displayName}</span>
                {/* Role badge */}
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                  userRole === 'admin' ? 'bg-purple-500/20 text-purple-400' :
                  userRole === 'manager' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-gray-500/20 text-gray-400'
                }`}>
                  {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                </span>
              </div>
              <div className="text-gray-400 text-sm truncate">{user?.email || 'user@example.com'}</div>
            </div>
          </div>
        </div>

        {/* Activity Status Section */}
        <div className="px-3 py-2 border-b border-gray-700/50">
          <div className="relative">
            <button
              onClick={() => setShowStatusMenu(!showStatusMenu)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg ${currentStatus.bgColor} transition-colors hover:opacity-80`}
            >
              <div className="flex items-center space-x-2">
                <Circle className={`w-3 h-3 ${currentStatus.color.replace('bg-', 'text-').replace('-500', '-400')}`} fill="currentColor" />
                <span className="text-sm text-white">{currentStatus.label}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showStatusMenu ? 'rotate-180' : ''}`} />
            </button>

            {/* Status submenu */}
            <AnimatePresence>
              {showStatusMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-gray-700/90 rounded-lg border border-gray-600 overflow-hidden z-10"
                >
                  {(Object.keys(statusConfig) as ActivityStatus[]).map((status) => (
                    <button
                      key={status}
                      onClick={() => handleStatusChange(status)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-600/50 transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        <Circle
                          className={`w-3 h-3 ${statusConfig[status].color.replace('bg-', 'text-').replace('-500', '-400')}`}
                          fill="currentColor"
                        />
                        <span className="text-sm">{statusConfig[status].label}</span>
                      </div>
                      {activityStatus === status && <Check className="w-4 h-4 text-green-400" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-3 py-2 border-b border-gray-700/50">
          <div className="flex items-center gap-2">
            {/* Quick Search */}
            <button
              onClick={() => {
                setIsOpen(false);
                // Dispatch keyboard shortcut event to trigger search
                const event = new KeyboardEvent('keydown', {
                  key: 'k',
                  code: 'KeyK',
                  ctrlKey: !isMac,
                  metaKey: isMac,
                  bubbles: true
                });
                document.dispatchEvent(event);
              }}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors"
              title="Quick Search"
            >
              <Search className="w-4 h-4 text-gray-400" />
              <span className="text-xs text-gray-300">Search</span>
              <kbd className="px-1.5 py-0.5 text-[10px] text-gray-500 bg-gray-800/50 rounded border border-gray-600/50">
                {isMac ? '⌘' : 'Ctrl'}K
              </kbd>
            </button>

            {/* Notifications Toggle */}
            <button
              onClick={() => {
                updateSettings('notifications', {
                  pushNotifications: !settings.notifications.pushNotifications
                });
              }}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                settings.notifications.pushNotifications
                  ? 'bg-purple-600/30 hover:bg-purple-600/40 border border-purple-500/30'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
              title={settings.notifications.pushNotifications ? 'Turn off notifications' : 'Turn on notifications'}
            >
              <Bell className={`w-4 h-4 ${settings.notifications.pushNotifications ? 'text-purple-400' : 'text-gray-400'}`} />
              <span className={`text-xs ${settings.notifications.pushNotifications ? 'text-purple-300' : 'text-gray-300'}`}>
                {settings.notifications.pushNotifications ? 'On' : 'Off'}
              </span>
            </button>
          </div>
        </div>

        {/* Menu Items */}
        <div className="py-2">
          <button
            onClick={() => handleNavigate('settings')}
            className="w-full flex items-center space-x-3 px-4 py-2.5 text-left text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
          >
            <User className="w-4 h-4 text-gray-400" />
            <span className="text-sm">Profile</span>
          </button>

          <button
            onClick={() => handleNavigate('settings')}
            className="w-full flex items-center space-x-3 px-4 py-2.5 text-left text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
          >
            <Settings className="w-4 h-4 text-gray-400" />
            <span className="text-sm">Settings</span>
          </button>

          <button
            onClick={() => handleNavigate('settings?tab=billing')}
            className="w-full flex items-center space-x-3 px-4 py-2.5 text-left text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
          >
            <CreditCard className="w-4 h-4 text-gray-400" />
            <span className="text-sm">Billing & Subscription</span>
          </button>

          <button
            onClick={() => {
              setIsOpen(false);
              // Dispatch custom event to open keyboard shortcuts modal
              window.dispatchEvent(new CustomEvent('open-keyboard-shortcuts'));
            }}
            className="w-full flex items-center justify-between px-4 py-2.5 text-left text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
          >
            <div className="flex items-center space-x-3">
              <Keyboard className="w-4 h-4 text-gray-400" />
              <span className="text-sm">Keyboard Shortcuts</span>
            </div>
            <kbd className="px-1.5 py-0.5 text-xs text-gray-500 bg-gray-700/50 rounded border border-gray-600/50">
              ?
            </kbd>
          </button>
        </div>

        {/* Help Section */}
        <div className="border-t border-gray-700/50 py-2">
          <button
            onClick={() => handleNavigate('knowledge-base')}
            className="w-full flex items-center space-x-3 px-4 py-2.5 text-left text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
          >
            <FileText className="w-4 h-4 text-gray-400" />
            <span className="text-sm">Knowledge Base</span>
          </button>

          <a
            href="https://docs.ivertonai.com"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between px-4 py-2.5 text-left text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
            onClick={() => setIsOpen(false)}
          >
            <div className="flex items-center space-x-3">
              <HelpCircle className="w-4 h-4 text-gray-400" />
              <span className="text-sm">Documentation</span>
            </div>
            <ExternalLink className="w-3 h-3 text-gray-500" />
          </a>
        </div>

        {/* Logout */}
        <div className="border-t border-gray-700 py-2">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-2.5 text-left text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm">Log out</span>
          </button>
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  ) : null;

  return (
    <div className="relative">
      <motion.button
        ref={buttonRef}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 p-1.5 bg-gray-700/50 hover:bg-gray-700 rounded-xl transition-colors ${
          isMobile ? '' : 'pr-3'
        }`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="User menu"
      >
        <div className="relative">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">{initials}</span>
          </div>
          {/* Status indicator */}
          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${currentStatus.color} rounded-full border-2 border-gray-700`} />
        </div>
        {!isMobile && (
          <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        )}
      </motion.button>
      {dropdown}
    </div>
  );
};

export default UserMenu;
