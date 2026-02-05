import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';

interface CustomCode {
  id: string;
  name: string;
  type: 'css' | 'javascript';
  code: string;
  enabled: boolean;
  position: 'head' | 'body-start' | 'body-end';
  createdAt: string;
  updatedAt: string;
}

interface UseCustomCodeOptions {
  portalId: string;
  enabled?: boolean;
}

// API helper for custom code
const customCodeApi = {
  async getAll(portalId: string, enabledOnly?: boolean) {
    const params = enabledOnly !== undefined ? { enabled: enabledOnly } : {};
    const response = await apiClient.get(`/portal-custom-code/${portalId}`, { params });
    return response.data;
  },

  async create(portalId: string, data: Omit<CustomCode, 'id' | 'createdAt' | 'updatedAt'>) {
    const response = await apiClient.post(`/portal-custom-code/${portalId}`, data);
    return response.data;
  },

  async update(portalId: string, id: string, updates: Partial<CustomCode>) {
    const response = await apiClient.put(`/portal-custom-code/${portalId}/${id}`, updates);
    return response.data;
  },

  async delete(portalId: string, id: string) {
    const response = await apiClient.delete(`/portal-custom-code/${portalId}/${id}`);
    return response.data;
  },

  async toggle(portalId: string, id: string) {
    const response = await apiClient.patch(`/portal-custom-code/${portalId}/${id}/toggle`);
    return response.data;
  }
};

export const useCustomCode = ({ portalId, enabled = true }: UseCustomCodeOptions) => {
  const [customCodes, setCustomCodes] = useState<CustomCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load custom codes from backend API (MongoDB)
  const loadCustomCodes = useCallback(async () => {
    if (!enabled || !portalId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await customCodeApi.getAll(portalId, true);

      if (response.success) {
        setCustomCodes(response.data || []);
      } else {
        throw new Error(response.error || 'Failed to load custom codes');
      }
    } catch (err) {
      console.error('Error loading custom codes:', err);
      setError(err instanceof Error ? err.message : 'Failed to load custom codes');
    } finally {
      setLoading(false);
    }
  }, [portalId, enabled]);

  // Apply CSS codes to the document
  const applyCSSCodes = useCallback(() => {
    if (!enabled) return;

    // Remove existing custom CSS
    const existingStyles = document.querySelectorAll('style[data-custom-portal-css]');
    existingStyles.forEach(style => style.remove());

    // Apply new CSS codes
    const cssCode = customCodes
      .filter(code => code.type === 'css' && code.enabled)
      .map(code => code.code)
      .join('\n\n');

    if (cssCode.trim()) {
      const styleElement = document.createElement('style');
      styleElement.setAttribute('data-custom-portal-css', 'true');
      styleElement.textContent = cssCode;

      // Insert based on position
      const headCodes = customCodes.filter(code =>
        code.type === 'css' && code.enabled && code.position === 'head'
      );

      if (headCodes.length > 0) {
        document.head.appendChild(styleElement);
      }
    }
  }, [customCodes, enabled]);

  // Apply JavaScript codes to the document
  const applyJavaScriptCodes = useCallback(() => {
    if (!enabled) return;

    // Remove existing custom scripts
    const existingScripts = document.querySelectorAll('script[data-custom-portal-js]');
    existingScripts.forEach(script => script.remove());

    // Apply JavaScript codes based on position
    const jsCodes = customCodes.filter(code => code.type === 'javascript' && code.enabled);

    jsCodes.forEach(code => {
      if (!code.code.trim()) return;

      try {
        const scriptElement = document.createElement('script');
        scriptElement.setAttribute('data-custom-portal-js', 'true');
        scriptElement.textContent = code.code;

        switch (code.position) {
          case 'head':
            document.head.appendChild(scriptElement);
            break;
          case 'body-start':
            document.body.insertBefore(scriptElement, document.body.firstChild);
            break;
          case 'body-end':
            document.body.appendChild(scriptElement);
            break;
          default:
            document.head.appendChild(scriptElement);
        }
      } catch (err) {
        console.error(`Error executing custom JavaScript "${code.name}":`, err);
      }
    });
  }, [customCodes, enabled]);

  // Apply all custom codes
  const applyCustomCodes = useCallback(() => {
    if (!enabled || loading) return;

    applyCSSCodes();
    applyJavaScriptCodes();
  }, [enabled, loading, applyCSSCodes, applyJavaScriptCodes]);

  // Security validation for custom code
  const validateCode = useCallback((code: string, type: 'css' | 'javascript'): { valid: boolean; warnings: string[] } => {
    const warnings: string[] = [];

    if (type === 'javascript') {
      // Check for potentially dangerous patterns
      const dangerousPatterns = [
        { pattern: /document\.cookie/gi, warning: 'Accessing document.cookie detected' },
        { pattern: /localStorage\.setItem.*token|password|auth/gi, warning: 'Potential credential storage detected' },
        { pattern: /sessionStorage\.setItem.*token|password|auth/gi, warning: 'Potential credential storage detected' },
        { pattern: /fetch.*\/api\/.*password|token|auth/gi, warning: 'Potential API credential access detected' },
        { pattern: /window\.location\.href\s*=/gi, warning: 'Page redirect detected' },
        { pattern: /eval\s*\(/gi, warning: 'eval() usage detected (security risk)' },
        { pattern: /innerHTML\s*=/gi, warning: 'innerHTML assignment detected (XSS risk)' },
        { pattern: /outerHTML\s*=/gi, warning: 'outerHTML assignment detected (XSS risk)' }
      ];

      dangerousPatterns.forEach(({ pattern, warning }) => {
        if (pattern.test(code)) {
          warnings.push(warning);
        }
      });

      // Check for external resource loading
      if (/src\s*=\s*["']https?:\/\/[^"']+/gi.test(code)) {
        warnings.push('External resource loading detected');
      }
    }

    if (type === 'css') {
      // Check for CSS injection patterns
      const dangerousPatterns = [
        { pattern: /javascript:/gi, warning: 'JavaScript URL in CSS detected' },
        { pattern: /@import.*url\(/gi, warning: 'External CSS import detected' },
        { pattern: /expression\s*\(/gi, warning: 'CSS expression usage detected (IE only, but risky)' }
      ];

      dangerousPatterns.forEach(({ pattern, warning }) => {
        if (pattern.test(code)) {
          warnings.push(warning);
        }
      });
    }

    return {
      valid: warnings.length === 0,
      warnings
    };
  }, []);

  // Save custom code via backend API (MongoDB)
  const saveCustomCode = useCallback(async (codeData: Omit<CustomCode, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      setError(null);

      // Validate code before saving
      const validation = validateCode(codeData.code, codeData.type);
      if (!validation.valid) {
        const proceed = window.confirm(
          `Security warnings detected:\n${validation.warnings.join('\n')}\n\nDo you want to proceed?`
        );
        if (!proceed) {
          throw new Error('Code validation failed');
        }
      }

      const response = await customCodeApi.create(portalId, codeData);

      if (response.success) {
        setCustomCodes(prev => [...prev, response.data]);
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to save custom code');
      }
    } catch (err) {
      console.error('Error saving custom code:', err);
      setError(err instanceof Error ? err.message : 'Failed to save custom code');
      throw err;
    }
  }, [portalId, validateCode]);

  // Update custom code via backend API (MongoDB)
  const updateCustomCode = useCallback(async (id: string, updates: Partial<CustomCode>) => {
    try {
      setError(null);

      // Validate code if it's being updated
      if (updates.code && updates.type) {
        const validation = validateCode(updates.code, updates.type);
        if (!validation.valid) {
          const proceed = window.confirm(
            `Security warnings detected:\n${validation.warnings.join('\n')}\n\nDo you want to proceed?`
          );
          if (!proceed) {
            throw new Error('Code validation failed');
          }
        }
      }

      const response = await customCodeApi.update(portalId, id, updates);

      if (response.success) {
        setCustomCodes(prev => prev.map(code => code.id === id ? response.data : code));
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to update custom code');
      }
    } catch (err) {
      console.error('Error updating custom code:', err);
      setError(err instanceof Error ? err.message : 'Failed to update custom code');
      throw err;
    }
  }, [portalId, validateCode]);

  // Delete custom code via backend API (MongoDB)
  const deleteCustomCode = useCallback(async (id: string) => {
    try {
      setError(null);

      const response = await customCodeApi.delete(portalId, id);

      if (response.success) {
        setCustomCodes(prev => prev.filter(code => code.id !== id));
      } else {
        throw new Error(response.error || 'Failed to delete custom code');
      }
    } catch (err) {
      console.error('Error deleting custom code:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete custom code');
      throw err;
    }
  }, [portalId]);

  // Toggle code enabled status via backend API (MongoDB)
  const toggleCustomCode = useCallback(async (id: string) => {
    try {
      setError(null);

      const response = await customCodeApi.toggle(portalId, id);

      if (response.success) {
        setCustomCodes(prev => prev.map(code => code.id === id ? response.data : code));
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to toggle custom code');
      }
    } catch (err) {
      console.error('Error toggling custom code:', err);
      setError(err instanceof Error ? err.message : 'Failed to toggle custom code');
      throw err;
    }
  }, [portalId]);

  // Load codes on mount and portal change
  useEffect(() => {
    loadCustomCodes();
  }, [loadCustomCodes]);

  // Apply codes when they change
  useEffect(() => {
    applyCustomCodes();
  }, [applyCustomCodes]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (enabled) {
        // Remove custom CSS
        const existingStyles = document.querySelectorAll('style[data-custom-portal-css]');
        existingStyles.forEach(style => style.remove());

        // Remove custom JS (scripts can't be "undone" but we can clean up the elements)
        const existingScripts = document.querySelectorAll('script[data-custom-portal-js]');
        existingScripts.forEach(script => script.remove());
      }
    };
  }, [enabled]);

  return {
    customCodes,
    loading,
    error,
    saveCustomCode,
    updateCustomCode,
    deleteCustomCode,
    toggleCustomCode,
    validateCode,
    refreshCodes: loadCustomCodes,
    applyCustomCodes
  };
};
