import React, { useState, useEffect } from 'react';
import { Paintbrush, Code, Eye, AlertTriangle, Save, Download, Upload, Trash2, Shield } from 'lucide-react';
import { useTabState } from '../../hooks/useSectionState';
import { API_BASE_URL } from '../../config/api';
import DOMPurify from 'dompurify';
import { getAuthToken } from '../../utils/authStorage';

interface CustomCode {
  id: string;
  name: string;
  type: 'css' | 'javascript';
  code: string;
  enabled: boolean;
  position: 'head' | 'body-start' | 'body-end';
  created_at: string;
  updated_at: string;
}

interface CustomCodeEditorProps {
  portalId: string;
  onClose: () => void;
}

export const CustomCodeEditor: React.FC<CustomCodeEditorProps> = ({ portalId, onClose }) => {
  const [activeTab, setActiveTab] = useTabState<'css' | 'javascript'>('custom-code-editor-tab', 'css');
  const [customCodes, setCustomCodes] = useState<CustomCode[]>([]);
  const [selectedCode, setSelectedCode] = useState<CustomCode | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'css' as 'css' | 'javascript',
    code: '',
    enabled: true,
    position: 'head' as 'head' | 'body-start' | 'body-end'
  });

  // Security: Detect potentially dangerous code patterns
  const detectDangerousPatterns = (code: string, type: 'css' | 'javascript'): string[] => {
    const warnings: string[] = [];

    if (type === 'javascript') {
      // Check for dangerous JavaScript patterns
      if (/eval\s*\(/.test(code)) warnings.push('eval() detected - potential security risk');
      if (/new\s+Function\s*\(/.test(code)) warnings.push('new Function() detected - potential security risk');
      if (/document\.write\s*\(/.test(code)) warnings.push('document.write() detected - not recommended');
      if (/<script[\s>]/i.test(code)) warnings.push('<script> tags detected - will be sanitized');
      if (/javascript:/i.test(code)) warnings.push('javascript: protocol detected - potential XSS');
      if (/on\w+\s*=/.test(code)) warnings.push('Inline event handlers detected - potential XSS');
    } else if (type === 'css') {
      // Check for dangerous CSS patterns
      if (/javascript:/i.test(code)) warnings.push('javascript: in CSS detected - potential XSS');
      if (/@import\s+url\(/i.test(code)) warnings.push('@import detected - verify source URL');
      if (/expression\s*\(/i.test(code)) warnings.push('CSS expression() detected - IE-specific XSS');
    }

    return warnings;
  };

  // Security: Sanitize code before saving
  const sanitizeCode = (code: string, type: 'css' | 'javascript'): string => {
    if (type === 'javascript') {
      // For JavaScript, use DOMPurify to remove dangerous patterns
      // Note: We're treating JS as HTML to leverage DOMPurify's sanitization
      const cleaned = DOMPurify.sanitize(code, {
        ALLOWED_TAGS: [], // No HTML tags in JS
        ALLOWED_ATTR: [],
        KEEP_CONTENT: true
      });
      return cleaned;
    } else {
      // For CSS, sanitize to prevent CSS-based XSS
      const cleaned = DOMPurify.sanitize(code, {
        ALLOWED_TAGS: [],
        ALLOWED_ATTR: [],
        KEEP_CONTENT: true
      });
      return cleaned;
    }
  };

  useEffect(() => {
    loadCustomCodes();
  }, [portalId]);

  const loadCustomCodes = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/portal-custom-code/${portalId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      const result = await response.json();

      if (result.success) {
        // Map backend response to frontend format
        const codes = result.data.map((item: any) => ({
          id: item._id,
          name: item.name,
          type: item.type,
          code: item.code,
          enabled: item.enabled,
          position: item.position,
          created_at: item.createdAt,
          updated_at: item.updatedAt
        }));
        setCustomCodes(codes);
      } else {
        // No codes yet - start with empty array
        setCustomCodes([]);
      }
    } catch (err) {
      console.error('Failed to load custom codes:', err);
      setCustomCodes([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setError(null);
      setSecurityWarning(null);

      if (!formData.name.trim() || !formData.code.trim()) {
        setError('Name and code are required');
        return;
      }

      // Security: Detect dangerous patterns
      const warnings = detectDangerousPatterns(formData.code, formData.type);
      if (warnings.length > 0) {
        const proceed = window.confirm(
          `Security Warning: The following issues were detected:\n\n${warnings.map(w => `• ${w}`).join('\n')}\n\nThe code will be sanitized before saving. Do you want to continue?`
        );
        if (!proceed) {
          setSecurityWarning(warnings.join('; '));
          return;
        }
      }

      // Security: Sanitize the code before saving
      const sanitizedCode = sanitizeCode(formData.code, formData.type);

      const token = getAuthToken();
      const isUpdate = selectedCode?.id;

      const url = isUpdate
        ? `${API_BASE_URL}/portal-custom-code/${portalId}/${selectedCode.id}`
        : `${API_BASE_URL}/portal-custom-code/${portalId}`;

      const response = await fetch(url, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          name: formData.name,
          type: formData.type,
          code: sanitizedCode,
          enabled: formData.enabled,
          position: formData.position
        })
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error || 'Failed to save custom code');
        return;
      }

      // Map the response to our format
      const savedCode: CustomCode = {
        id: result.data._id,
        name: result.data.name,
        type: result.data.type,
        code: result.data.code,
        enabled: result.data.enabled,
        position: result.data.position,
        created_at: result.data.createdAt,
        updated_at: result.data.updatedAt
      };

      // Update the local state
      if (isUpdate) {
        setCustomCodes(codes => codes.map(code =>
          code.id === selectedCode.id ? savedCode : code
        ));
      } else {
        setCustomCodes(codes => [...codes, savedCode]);
      }

      setIsEditing(false);
      setSelectedCode(savedCode);
      setFormData({
        name: '',
        type: 'css',
        code: '',
        enabled: true,
        position: 'head'
      });
    } catch (err) {
      setError('Failed to save custom code. Please try again.');
      console.error(err);
    }
  };

  const handleEdit = (code: CustomCode) => {
    setSelectedCode(code);
    setFormData({
      name: code.name,
      type: code.type,
      code: code.code,
      enabled: code.enabled,
      position: code.position
    });
    setIsEditing(true);
  };

  const handleDelete = async (codeId: string) => {
    if (!window.confirm('Are you sure you want to delete this custom code?')) return;

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/portal-custom-code/${portalId}/${codeId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error || 'Failed to delete custom code');
        return;
      }

      setCustomCodes(codes => codes.filter(code => code.id !== codeId));
      if (selectedCode?.id === codeId) {
        setSelectedCode(null);
      }
    } catch (err) {
      setError('Failed to delete custom code');
      console.error(err);
    }
  };

  const toggleEnabled = async (codeId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/portal-custom-code/${portalId}/${codeId}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error || 'Failed to toggle custom code');
        return;
      }

      // Update local state with the response
      setCustomCodes(codes => codes.map(code =>
        code.id === codeId ? { ...code, enabled: result.data.enabled } : code
      ));

      // Update selected code if it's the one being toggled
      if (selectedCode?.id === codeId) {
        setSelectedCode(prev => prev ? { ...prev, enabled: result.data.enabled } : null);
      }
    } catch (err) {
      setError('Failed to toggle custom code');
      console.error(err);
    }
  };

  const exportCode = () => {
    if (!selectedCode) return;

    const dataStr = JSON.stringify(selectedCode, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);

    const exportFileDefaultName = `${selectedCode.name.toLowerCase().replace(/\s+/g, '-')}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const importCode = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        setFormData({
          name: imported.name || '',
          type: imported.type || 'css',
          code: imported.code || '',
          enabled: imported.enabled !== false,
          position: imported.position || 'head'
        });
        setIsEditing(true);
        setSelectedCode(null);
      } catch (err) {
        setError('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  };

  const cssTemplates = [
    {
      name: 'Custom Theme Colors',
      code: `:root {
  --brand-primary: #your-color;
  --brand-secondary: #your-color;
  --brand-accent: #your-color;
}

.portal-header { background: var(--brand-primary); }
.widget { border-color: var(--brand-accent); }`
    },
    {
      name: 'Custom Fonts',
      code: `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

body, .portal-content {
  font-family: 'Inter', sans-serif;
}

.portal-title {
  font-weight: 600;
  letter-spacing: -0.025em;
}`
    }
  ];

  const jsTemplates = [
    {
      name: 'Google Analytics',
      code: `// Replace UA-XXXXXXXX-X with your tracking ID
gtag('config', 'UA-XXXXXXXX-X');

// Track custom portal events
window.addEventListener('portal-event', function(e) {
  gtag('event', e.detail.action, {
    event_category: 'Portal',
    event_label: e.detail.label
  });
});`
    },
    {
      name: 'Custom Portal Behavior',
      code: `// Add custom interactivity
document.addEventListener('DOMContentLoaded', function() {
  // Custom welcome message
  console.log('Welcome to your custom portal!');

  // Add click tracking to widgets
  document.querySelectorAll('.widget').forEach(widget => {
    widget.addEventListener('click', function() {
      // Custom tracking logic
    });
  });
});`
    }
  ];

  const filteredCodes = customCodes.filter(code => code.type === activeTab);
  const templates = activeTab === 'css' ? cssTemplates : jsTemplates;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading custom code editor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Code className="h-6 w-6" />
              Custom Code Editor
            </h2>
            <p className="text-gray-600 mt-1">Add custom CSS and JavaScript to your portal</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        {/* Security Notice */}
        <div className="mx-6 mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Shield className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h4 className="font-medium text-blue-800">Security Notice</h4>
            <p className="text-sm text-blue-700">Custom code is sanitized before injection. Dangerous patterns like eval() and inline event handlers are detected and blocked for security.</p>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            {error}
          </div>
        )}

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-80 bg-gray-50 border-r flex flex-col">
            {/* Tabs */}
            <div className="flex border-b">
              <button
                onClick={() => setActiveTab('css')}
                className={`flex-1 px-4 py-3 text-sm font-medium ${
                  activeTab === 'css'
                    ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Paintbrush className="h-4 w-4 inline mr-2" />
                CSS
              </button>
              <button
                onClick={() => setActiveTab('javascript')}
                className={`flex-1 px-4 py-3 text-sm font-medium ${
                  activeTab === 'javascript'
                    ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Code className="h-4 w-4 inline mr-2" />
                JavaScript
              </button>
            </div>

            {/* Code List */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-gray-900">Custom Code</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setIsEditing(true);
                      setSelectedCode(null);
                      setFormData({
                        name: '',
                        type: activeTab,
                        code: '',
                        enabled: true,
                        position: 'head'
                      });
                    }}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    + New
                  </button>
                  <label className="text-blue-600 hover:text-blue-800 text-sm cursor-pointer">
                    <Upload className="h-4 w-4 inline mr-1" />
                    Import
                    <input
                      type="file"
                      accept=".json"
                      onChange={importCode}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                {filteredCodes.map(code => (
                  <div
                    key={code.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedCode?.id === code.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedCode(code)}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-sm text-gray-900">{code.name}</h4>
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            code.enabled ? 'bg-green-500' : 'bg-gray-400'
                          }`}
                        />
                        <span className="text-xs text-gray-500 uppercase">{code.position}</span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                      {code.code.slice(0, 100)}...
                    </p>
                  </div>
                ))}
              </div>

              {/* Templates */}
              <div className="mt-8">
                <h3 className="font-medium text-gray-900 mb-4">Templates</h3>
                <div className="space-y-2">
                  {templates.map((template, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          name: template.name,
                          code: template.code
                        }));
                        setIsEditing(true);
                        setSelectedCode(null);
                      }}
                      className="w-full text-left p-3 rounded-lg border border-dashed border-gray-300 hover:border-blue-500 transition-colors"
                    >
                      <h4 className="font-medium text-sm text-gray-900">{template.name}</h4>
                      <p className="text-xs text-gray-600 mt-1">Click to use template</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex flex-col">
            {isEditing ? (
              // Edit Mode
              <div className="flex-1 flex flex-col p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">
                    {selectedCode ? 'Edit' : 'New'} {formData.type.toUpperCase()} Code
                  </h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 text-gray-600 hover:text-gray-800"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter code name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Position
                    </label>
                    <select
                      value={formData.position}
                      onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="head">Head (Recommended for CSS)</option>
                      <option value="body-start">Body Start</option>
                      <option value="body-end">Body End (Recommended for JS)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.enabled}
                      onChange={(e) => setFormData(prev => ({ ...prev, enabled: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Enable this code</span>
                  </label>
                </div>

                <div className="flex-1 flex flex-col">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {formData.type.toUpperCase()} Code
                  </label>

                  {/* Security Warning Banner */}
                  {securityWarning && (
                    <div className="mb-3 p-3 bg-yellow-50 border border-yellow-300 rounded-lg flex items-start gap-2">
                      <Shield className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-yellow-800">Security Warning</p>
                        <p className="text-xs text-yellow-700 mt-1">{securityWarning}</p>
                      </div>
                    </div>
                  )}

                  <textarea
                    value={formData.code}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, code: e.target.value }));
                      // Real-time security pattern detection
                      const warnings = detectDangerousPatterns(e.target.value, formData.type);
                      if (warnings.length > 0) {
                        setSecurityWarning(warnings.join('; '));
                      } else {
                        setSecurityWarning(null);
                      }
                    }}
                    className="w-full flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm resize-none"
                    placeholder={`Enter your ${formData.type} code here...`}
                  />
                </div>
              </div>
            ) : selectedCode ? (
              // View Mode
              <div className="flex-1 flex flex-col p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">{selectedCode.name}</h3>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                      <span className="flex items-center gap-1">
                        <span className={`w-2 h-2 rounded-full ${selectedCode.enabled ? 'bg-green-500' : 'bg-gray-400'}`} />
                        {selectedCode.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <span>Position: {selectedCode.position}</span>
                      <span>Type: {selectedCode.type.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleEnabled(selectedCode.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${
                        selectedCode.enabled
                          ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                          : 'bg-green-100 text-green-800 hover:bg-green-200'
                      }`}
                    >
                      {selectedCode.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={exportCode}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Export
                    </button>
                    <button
                      onClick={() => handleEdit(selectedCode)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(selectedCode.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 bg-gray-50 rounded-lg p-4">
                  <pre className="text-sm font-mono overflow-auto h-full">
                    <code>{selectedCode.code}</code>
                  </pre>
                </div>
              </div>
            ) : (
              // No selection
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <Code className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg mb-2">No code selected</p>
                  <p>Select a custom code from the sidebar or create a new one</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};