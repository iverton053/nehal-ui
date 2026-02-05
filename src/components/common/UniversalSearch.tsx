import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  Command,
  User,
  FileText,
  Mail,
  Calendar,
  DollarSign,
  Settings,
  Zap,
  Users,
  Clock,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAuthToken } from '../../utils/authStorage';

interface SearchResult {
  id: string;
  type: 'client' | 'task' | 'email' | 'invoice' | 'workflow' | 'document' | 'setting' | 'team-member';
  title: string;
  subtitle?: string;
  path: string;
  icon: React.ReactNode;
  metadata?: Record<string, any>;
}

interface SearchCategory {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface UniversalSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

const UniversalSearch: React.FC<UniversalSearchProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const categories: SearchCategory[] = [
    { id: 'all', label: 'All', icon: <Search className="w-4 h-4" /> },
    { id: 'client', label: 'Clients', icon: <Users className="w-4 h-4" /> },
    { id: 'task', label: 'Tasks', icon: <FileText className="w-4 h-4" /> },
    { id: 'email', label: 'Emails', icon: <Mail className="w-4 h-4" /> },
    { id: 'invoice', label: 'Invoices', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'workflow', label: 'Automations', icon: <Zap className="w-4 h-4" /> }
  ];

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      // Load recent searches
      const recent = localStorage.getItem('recentSearches');
      if (recent) {
        setRecentSearches(JSON.parse(recent).slice(0, 5));
      }
    } else {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Search function
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);

    try {
      const API_URL = '';
      const token = getAuthToken();
      const response = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(searchQuery)}&category=${selectedCategory || 'all'}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      const searchResults: SearchResult[] = (data.data || []).map((item: any, index: number) => ({
        id: item.id || `result-${index}`,
        type: item.type as SearchResult['type'],
        title: item.title,
        subtitle: item.subtitle,
        path: item.path,
        icon: getTypeIcon(item.type)
      }));

      setResults(searchResults.slice(0, 10));
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setIsSearching(false);
      setSelectedIndex(0);
    }
  }, [selectedCategory]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(query);
    }, 200);

    return () => clearTimeout(timer);
  }, [query, performSearch]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'client': return <Users className="w-4 h-4 text-blue-500" />;
      case 'task': return <FileText className="w-4 h-4 text-green-500" />;
      case 'email': return <Mail className="w-4 h-4 text-purple-500" />;
      case 'invoice': return <DollarSign className="w-4 h-4 text-emerald-500" />;
      case 'workflow': return <Zap className="w-4 h-4 text-yellow-500" />;
      case 'document': return <FileText className="w-4 h-4 text-orange-500" />;
      case 'team-member': return <User className="w-4 h-4 text-pink-500" />;
      case 'setting': return <Settings className="w-4 h-4 text-gray-500" />;
      default: return <Search className="w-4 h-4 text-gray-500" />;
    }
  };

  const handleSelect = (result: SearchResult) => {
    // Save to recent searches
    const newRecent = [query, ...recentSearches.filter(s => s !== query)].slice(0, 5);
    setRecentSearches(newRecent);
    localStorage.setItem('recentSearches', JSON.stringify(newRecent));

    // Navigate
    navigate(result.path);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(i => Math.min(i + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(i => Math.max(i - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
        break;
      case 'Escape':
        onClose();
        break;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-20"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Search Input */}
          <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700">
            <Search className="w-5 h-5 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search clients, tasks, emails, invoices..."
              className="flex-1 bg-transparent border-none outline-none text-gray-900 dark:text-white placeholder-gray-400"
            />
            {isSearching && <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />}
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-gray-100 dark:bg-gray-700 text-xs text-gray-500">
              <Command className="w-3 h-3" />
              <span>K</span>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Category Filters */}
          <div className="flex gap-2 p-3 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id === 'all' ? null : cat.id)}
                className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-full whitespace-nowrap transition-colors ${
                  (selectedCategory === cat.id) || (cat.id === 'all' && !selectedCategory)
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {cat.icon}
                {cat.label}
              </button>
            ))}
          </div>

          {/* Results */}
          <div className="max-h-96 overflow-y-auto">
            {query.trim() === '' && recentSearches.length > 0 && (
              <div className="p-4">
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                  Recent Searches
                </div>
                <div className="space-y-1">
                  {recentSearches.map((search, i) => (
                    <button
                      key={i}
                      onClick={() => setQuery(search)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-700 dark:text-gray-300">{search}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.length > 0 && (
              <div className="p-2">
                {results.map((result, index) => (
                  <button
                    key={result.id}
                    onClick={() => handleSelect(result)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex items-center gap-3 w-full px-3 py-3 rounded-lg transition-colors ${
                      selectedIndex === index
                        ? 'bg-blue-50 dark:bg-blue-900/20'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                    }`}
                  >
                    <div className="flex-shrink-0">{result.icon}</div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="font-medium text-gray-900 dark:text-white truncate">
                        {result.title}
                      </div>
                      {result.subtitle && (
                        <div className="text-sm text-gray-500 truncate">
                          {result.subtitle}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-500 capitalize">
                        {result.type.replace('-', ' ')}
                      </span>
                      {selectedIndex === index && (
                        <ArrowRight className="w-4 h-4 text-blue-500" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {query.trim() !== '' && results.length === 0 && !isSearching && (
              <div className="p-8 text-center">
                <Search className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-gray-500 dark:text-gray-400">
                  No results found for "{query}"
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 text-xs text-gray-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-600">↑↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-600">↵</kbd>
                Select
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-600">Esc</kbd>
                Close
              </span>
            </div>
            <div>Press <kbd className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-600">⌘K</kbd> to search anywhere</div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default UniversalSearch;
