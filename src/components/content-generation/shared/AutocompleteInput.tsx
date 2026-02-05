import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Loader, Clock, X } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL, getAuthHeaders } from '../../../config/api';

interface Suggestion {
  value: string;
  count: number;
}

interface AutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  field: string;
  contentType: string;
  placeholder?: string;
  label?: string;
  className?: string;
  rows?: number;
  maxLength?: number;
  required?: boolean;
  disabled?: boolean;
  isTextarea?: boolean;
}

const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
  value,
  onChange,
  field,
  contentType,
  placeholder = '',
  label,
  className = '',
  rows = 1,
  maxLength,
  required = false,
  disabled = false,
  isTextarea = false
}) => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [hasFetched, setHasFetched] = useState(false);

  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch suggestions with debounce
  const fetchSuggestions = useCallback(async (query: string) => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        field,
        type: contentType,
        ...(query && { query })
      });

      const response = await axios.get(
        `${API_BASE_URL}/content/suggestions?${params}`,
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        setSuggestions(response.data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
      setHasFetched(true);
    }
  }, [field, contentType]);

  // Debounced fetch on value change
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Only fetch if the input is focused and has value or hasn't fetched yet
    if (isOpen) {
      debounceRef.current = setTimeout(() => {
        fetchSuggestions(value);
      }, 300);
    }

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [value, isOpen, fetchSuggestions]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
        if (selectedIndex >= 0 && suggestions[selectedIndex]) {
          e.preventDefault();
          handleSelectSuggestion(suggestions[selectedIndex].value);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  // Handle suggestion selection
  const handleSelectSuggestion = (selectedValue: string) => {
    onChange(selectedValue);
    setIsOpen(false);
    setSelectedIndex(-1);
  };

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle focus
  const handleFocus = () => {
    setIsOpen(true);
    if (!hasFetched) {
      fetchSuggestions(value);
    }
  };

  // Clear input
  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  const inputClasses = `
    w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl
    text-white placeholder-gray-400
    focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50
    transition-all duration-200
    ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
    ${className}
  `.trim();

  const InputComponent = isTextarea ? 'textarea' : 'input';

  return (
    <div className="relative">
      {label && (
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {label}
          {required && <span className="text-red-400 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        <InputComponent
          ref={inputRef as any}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={inputClasses}
          rows={isTextarea ? rows : undefined}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
        />

        {/* Right side icons */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {isLoading && (
            <Loader className="w-4 h-4 text-gray-400 animate-spin" />
          )}
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Suggestions dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-gray-800 border border-white/20 rounded-xl shadow-xl overflow-hidden"
        >
          <div className="py-1 max-h-60 overflow-y-auto">
            {suggestions.map((suggestion, index) => (
              <button
                key={suggestion.value}
                type="button"
                onClick={() => handleSelectSuggestion(suggestion.value)}
                className={`
                  w-full px-4 py-2.5 text-left flex items-center justify-between
                  transition-colors duration-150
                  ${index === selectedIndex
                    ? 'bg-purple-600/30 text-white'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                  }
                `}
              >
                <span className="truncate">{suggestion.value}</span>
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Clock className="w-3 h-3" />
                  {suggestion.count}x
                </span>
              </button>
            ))}
          </div>

          {/* Footer hint */}
          <div className="px-3 py-2 bg-gray-900/50 border-t border-white/10">
            <p className="text-xs text-gray-500">
              Based on your previous inputs
            </p>
          </div>
        </div>
      )}

      {/* Empty state when open but no suggestions */}
      {isOpen && hasFetched && suggestions.length === 0 && !isLoading && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-gray-800 border border-white/20 rounded-xl shadow-xl overflow-hidden"
        >
          <div className="px-4 py-3 text-center text-gray-400 text-sm">
            No previous values found
          </div>
        </div>
      )}
    </div>
  );
};

export default AutocompleteInput;
