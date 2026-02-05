import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, FileText, Database, Table, ChevronDown, Check, Loader2 } from 'lucide-react';

export type ExportFormat = 'pdf' | 'csv' | 'xlsx' | 'json';

interface ExportOption {
  id: ExportFormat;
  label: string;
  description: string;
  icon: React.ElementType;
}

interface ExportDropdownProps {
  onExport: (format: ExportFormat) => Promise<void> | void;
  formats?: ExportFormat[];
  disabled?: boolean;
  isExporting?: boolean;
  buttonText?: string;
  buttonClassName?: string;
  dropdownClassName?: string;
  variant?: 'button' | 'hover' | 'modal';
  size?: 'sm' | 'md' | 'lg';
}

const defaultExportOptions: ExportOption[] = [
  { id: 'pdf', label: 'PDF Report', description: 'Professional formatted document', icon: FileText },
  { id: 'xlsx', label: 'Excel (.xlsx)', description: 'Spreadsheet with formatting', icon: Table },
  { id: 'csv', label: 'CSV', description: 'Simple comma-separated data', icon: Database },
  { id: 'json', label: 'JSON', description: 'Raw data for developers', icon: Database },
];

const ExportDropdown: React.FC<ExportDropdownProps> = ({
  onExport,
  formats = ['pdf', 'xlsx', 'csv', 'json'],
  disabled = false,
  isExporting = false,
  buttonText = 'Export',
  buttonClassName = '',
  dropdownClassName = '',
  variant = 'button',
  size = 'md',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const availableOptions = defaultExportOptions.filter(opt => formats.includes(opt.id));

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExport = async (format: ExportFormat) => {
    setSelectedFormat(format);
    setIsOpen(false);
    try {
      await onExport(format);
    } finally {
      setSelectedFormat(null);
    }
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };

  const baseButtonClass = `flex items-center space-x-2 rounded-lg font-medium transition-colors ${sizeClasses[size]}`;
  const defaultButtonClass = 'bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 disabled:cursor-not-allowed';

  // Hover variant - dropdown appears on hover
  if (variant === 'hover') {
    return (
      <div className="relative group" ref={dropdownRef}>
        <button
          disabled={disabled || isExporting}
          className={`${baseButtonClass} ${buttonClassName || defaultButtonClass}`}
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>{buttonText}</span>
        </button>
        <div className={`absolute right-0 mt-1 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 ${dropdownClassName}`}>
          {availableOptions.map((option, index) => {
            const Icon = option.icon;
            const isFirst = index === 0;
            const isLast = index === availableOptions.length - 1;
            return (
              <button
                key={option.id}
                onClick={() => handleExport(option.id)}
                disabled={isExporting}
                className={`w-full px-4 py-2.5 text-left text-gray-300 hover:bg-gray-700 hover:text-white text-sm flex items-center space-x-3 transition-colors disabled:opacity-50
                  ${isFirst ? 'rounded-t-lg' : ''}
                  ${isLast ? 'rounded-b-lg' : 'border-b border-gray-700/50'}`}
              >
                <Icon className="w-4 h-4 text-gray-400" />
                <div className="flex-1">
                  <div className="font-medium">{option.label}</div>
                  <div className="text-xs text-gray-500">{option.description}</div>
                </div>
                {selectedFormat === option.id && <Loader2 className="w-4 h-4 animate-spin text-purple-400" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Button variant - click to open dropdown
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled || isExporting}
        className={`${baseButtonClass} ${buttonClassName || defaultButtonClass}`}
      >
        {isExporting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        <span>{buttonText}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={`absolute right-0 mt-2 w-56 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-50 overflow-hidden ${dropdownClassName}`}
          >
            <div className="p-2">
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider px-2 py-1.5 mb-1">
                Choose Format
              </div>
              {availableOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    onClick={() => handleExport(option.id)}
                    disabled={isExporting}
                    className="w-full px-3 py-2.5 text-left text-gray-300 hover:bg-gray-700/50 hover:text-white rounded-lg text-sm flex items-center space-x-3 transition-colors disabled:opacity-50"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gray-700/50 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">{option.label}</div>
                      <div className="text-xs text-gray-500">{option.description}</div>
                    </div>
                    {selectedFormat === option.id && (
                      <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ExportDropdown;
