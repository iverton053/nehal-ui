/**
 * NewButton
 *
 * Quick create dropdown for common actions.
 */

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Target, UserPlus, CheckSquare, Mail, FileText, Upload, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface NewButtonProps {
  isMobile?: boolean;
}

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  section: string;
  description?: string;
}

const quickActions: QuickAction[] = [
  {
    id: 'campaign',
    label: 'New Campaign',
    icon: <Target className="w-4 h-4" />,
    section: 'campaigns',
    description: 'Create ad campaign',
  },
  {
    id: 'contact',
    label: 'New Contact',
    icon: <UserPlus className="w-4 h-4" />,
    section: 'crm?action=new',
    description: 'Add to CRM',
  },
  {
    id: 'task',
    label: 'New Task',
    icon: <CheckSquare className="w-4 h-4" />,
    section: 'tasks?action=new',
    description: 'Create task',
  },
  {
    id: 'email',
    label: 'New Email',
    icon: <Mail className="w-4 h-4" />,
    section: 'email-marketing?action=new',
    description: 'Draft email',
  },
  {
    id: 'content',
    label: 'New Content',
    icon: <FileText className="w-4 h-4" />,
    section: 'ad-copy-generator',
    description: 'Generate with AI',
  },
  {
    id: 'upload',
    label: 'Upload File',
    icon: <Upload className="w-4 h-4" />,
    section: 'file-manager?action=upload',
    description: 'Add to files',
  },
];

const NewButton: React.FC<NewButtonProps> = ({ isMobile = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, right: 0 });
  const navigate = useNavigate();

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

  const handleAction = (action: QuickAction) => {
    // Only call navigate - DashboardLayout will sync state from URL
    // DO NOT call setActiveSection here to prevent race condition/flickering
    navigate(`/dashboard/${action.section}`);
    setIsOpen(false);
  };

  const dropdown = isOpen ? createPortal(
    <AnimatePresence>
      <motion.div
        ref={dropdownRef}
        initial={{ opacity: 0, y: -10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="fixed w-56 bg-gray-800/95 backdrop-blur-xl border border-gray-700 rounded-xl shadow-2xl overflow-hidden z-[100]"
        style={{ top: dropdownPosition.top, right: dropdownPosition.right }}
      >
        <div className="py-2">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => handleAction(action)}
              className="w-full flex items-center space-x-3 px-4 py-2.5 text-left text-gray-300 hover:text-white hover:bg-gray-700/50 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-purple-600/20 flex items-center justify-center text-purple-400">
                {action.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{action.label}</div>
                {action.description && (
                  <div className="text-xs text-gray-500 truncate">{action.description}</div>
                )}
              </div>
            </button>
          ))}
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
        className={`flex items-center space-x-2 px-3 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors ${
          isMobile ? 'px-2' : ''
        }`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Create new item"
      >
        <Plus className="w-4 h-4" />
        {!isMobile && (
          <>
            <span className="text-sm font-medium">New</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </>
        )}
      </motion.button>
      {dropdown}
    </div>
  );
};

export default NewButton;
