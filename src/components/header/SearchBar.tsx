/**
 * SearchBar
 *
 * Prominent search bar that opens the command palette.
 * Shows keyboard shortcut hint.
 */

import React from 'react';
import { Search } from 'lucide-react';

interface SearchBarProps {
  onOpenSearch?: () => void;
  isMobile?: boolean;
}

const SearchBar: React.FC<SearchBarProps> = ({ onOpenSearch, isMobile = false }) => {
  const handleClick = () => {
    onOpenSearch?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenSearch?.();
    }
  };

  if (isMobile) {
    // Compact button for mobile
    return (
      <button
        onClick={handleClick}
        className="p-2 rounded-xl bg-gray-700/50 hover:bg-gray-700 text-gray-300 transition-colors"
        aria-label="Search"
      >
        <Search className="w-5 h-5" />
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="flex items-center space-x-3 px-4 py-2.5 bg-gray-800/80 hover:bg-gray-700/80 border border-gray-700 hover:border-gray-600 rounded-xl transition-all cursor-pointer min-w-[240px] group"
      role="searchbox"
      aria-label="Search - Press Cmd+K or Ctrl+K"
      data-tour="command-bar-button"
    >
      <Search className="w-4 h-4 text-gray-400 group-hover:text-gray-300" />
      <span className="text-gray-400 group-hover:text-gray-300 text-sm flex-1 text-left">
        Search...
      </span>
      <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-xs text-gray-500 bg-gray-700/50 rounded border border-gray-600/50">
        <span className="text-[10px] mr-0.5">⌘</span>K
      </kbd>
    </button>
  );
};

export default SearchBar;
