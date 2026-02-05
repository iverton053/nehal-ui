import React, { useState, useEffect } from 'react';
import {
  X,
  FolderOpen,
  Star,
  StarOff,
  Trash2,
  Edit2,
  Plus,
  Search,
  Loader2,
  AlertCircle,
  Check,
  Clock,
  Tag
} from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../../../config/api';
import { ContentType } from '../../../utils/contentExport';

interface Template {
  _id: string;
  name: string;
  description?: string;
  templateType: string;
  inputConfig: any;
  isDefault: boolean;
  isFavorite: boolean;
  tags: string[];
  color: string;
  usageCount: number;
  lastUsedAt?: string;
  createdAt: string;
}

interface ContentTemplatesPanelProps {
  contentType: ContentType;
  isOpen: boolean;
  onClose: () => void;
  onLoadTemplate: (inputConfig: any, templateId: string) => void;
  currentInputConfig?: any;
}

const templateTypeMap: Record<ContentType, string> = {
  'blog': 'blog',
  'script': 'script',
  'ad-copy': 'ad-copy',
  'landing-page': 'landing-page',
  'repurposed': 'repurpose'
};

const ContentTemplatesPanel: React.FC<ContentTemplatesPanelProps> = ({
  contentType,
  isOpen,
  onClose,
  onLoadTemplate,
  currentInputConfig
}) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateDescription, setNewTemplateDescription] = useState('');
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen, contentType]);

  const loadTemplates = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        type: templateTypeMap[contentType],
        ...(search && { search })
      });

      const response = await fetch(`${API_BASE_URL}/content/templates?${params}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to load templates');

      const result = await response.json();
      setTemplates(result.data || []);
    } catch (err) {
      setError('Failed to load templates. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!newTemplateName.trim() || !currentInputConfig) return;

    setSavingTemplate(true);
    try {
      const url = editingTemplate
        ? `${API_BASE_URL}/content/templates/${editingTemplate._id}`
        : `${API_BASE_URL}/content/templates`;

      const response = await fetch(url, {
        method: editingTemplate ? 'PUT' : 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          name: newTemplateName.trim(),
          description: newTemplateDescription.trim(),
          templateType: templateTypeMap[contentType],
          inputConfig: currentInputConfig
        })
      });

      if (!response.ok) throw new Error('Failed to save template');

      setShowSaveModal(false);
      setNewTemplateName('');
      setNewTemplateDescription('');
      setEditingTemplate(null);
      loadTemplates();
    } catch (err) {
      console.error('Failed to save template:', err);
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleUseTemplate = async (template: Template) => {
    // Mark as used
    try {
      await fetch(`${API_BASE_URL}/content/templates/${template._id}/use`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });
    } catch (err) {
      console.error('Failed to mark template as used:', err);
    }

    onLoadTemplate(template.inputConfig, template._id);
    onClose();
  };

  const handleToggleFavorite = async (template: Template, e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      const response = await fetch(`${API_BASE_URL}/content/templates/${template._id}/favorite`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (response.ok) {
        const result = await response.json();
        setTemplates(prev =>
          prev.map(t =>
            t._id === template._id ? { ...t, isFavorite: result.data.isFavorite } : t
          )
        );
      }
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  const handleSetDefault = async (template: Template, e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      const response = await fetch(`${API_BASE_URL}/content/templates/${template._id}/default`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (response.ok) {
        setTemplates(prev =>
          prev.map(t => ({
            ...t,
            isDefault: t._id === template._id
          }))
        );
      }
    } catch (err) {
      console.error('Failed to set default:', err);
    }
  };

  const handleDelete = async (template: Template, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/content/templates/${template._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (response.ok) {
        setTemplates(prev => prev.filter(t => t._id !== template._id));
      }
    } catch (err) {
      console.error('Failed to delete template:', err);
    }
  };

  const handleEdit = (template: Template, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTemplate(template);
    setNewTemplateName(template.name);
    setNewTemplateDescription(template.description || '');
    setShowSaveModal(true);
  };

  const formatLastUsed = (dateString?: string) => {
    if (!dateString) return 'Never used';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Used today';
    if (diffDays === 1) return 'Used yesterday';
    if (diffDays < 7) return `Used ${diffDays} days ago`;
    return `Used ${date.toLocaleDateString()}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Panel */}
      <div className="absolute right-0 top-0 h-full w-full max-w-lg bg-white dark:bg-gray-900 shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <FolderOpen className="w-5 h-5 text-indigo-500" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Templates
            </h2>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              ({templates.length})
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Actions */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search templates..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadTemplates()}
                className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 outline-none text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {currentInputConfig && (
            <button
              onClick={() => setShowSaveModal(true)}
              className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Save Current as Template
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <AlertCircle className="w-12 h-12 text-red-400" />
              <p className="text-gray-500 dark:text-gray-400">{error}</p>
              <button
                onClick={loadTemplates}
                className="text-indigo-500 hover:text-indigo-600 text-sm font-medium"
              >
                Try again
              </button>
            </div>
          ) : templates.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <FolderOpen className="w-12 h-12 text-gray-300 dark:text-gray-600" />
              <p className="text-gray-500 dark:text-gray-400">No templates found</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 text-center px-8">
                Save your input configurations as templates for quick reuse
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {/* Sort: default first, then favorites, then by usage */}
              {templates
                .sort((a, b) => {
                  if (a.isDefault && !b.isDefault) return -1;
                  if (!a.isDefault && b.isDefault) return 1;
                  if (a.isFavorite && !b.isFavorite) return -1;
                  if (!a.isFavorite && b.isFavorite) return 1;
                  return b.usageCount - a.usageCount;
                })
                .map((template) => (
                  <div
                    key={template._id}
                    onClick={() => handleUseTemplate(template)}
                    className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {template.name}
                          </h3>
                          {template.isDefault && (
                            <span className="px-2 py-0.5 text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full">
                              Default
                            </span>
                          )}
                          {template.isFavorite && (
                            <Star className="w-4 h-4 text-yellow-500 fill-current flex-shrink-0" />
                          )}
                        </div>
                        {template.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 line-clamp-2">
                            {template.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatLastUsed(template.lastUsedAt)}
                          </span>
                          <span>Used {template.usageCount}x</span>
                        </div>
                        {template.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {template.tags.slice(0, 3).map((tag, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleToggleFavorite(template, e)}
                          className="p-1.5 text-gray-400 hover:text-yellow-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                          title={template.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          {template.isFavorite ? (
                            <Star className="w-4 h-4 fill-current text-yellow-500" />
                          ) : (
                            <StarOff className="w-4 h-4" />
                          )}
                        </button>
                        {!template.isDefault && (
                          <button
                            onClick={(e) => handleSetDefault(template, e)}
                            className="p-1.5 text-gray-400 hover:text-indigo-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                            title="Set as default"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={(e) => handleEdit(template, e)}
                          className="p-1.5 text-gray-400 hover:text-blue-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(template, e)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Save Template Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowSaveModal(false)} />
          <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {editingTemplate ? 'Edit Template' : 'Save as Template'}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="e.g., Product Launch Campaign"
                  className="w-full px-4 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 outline-none text-gray-900 dark:text-white"
                  maxLength={100}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={newTemplateDescription}
                  onChange={(e) => setNewTemplateDescription(e.target.value)}
                  placeholder="Brief description of when to use this template..."
                  rows={3}
                  className="w-full px-4 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 outline-none text-gray-900 dark:text-white resize-none"
                  maxLength={500}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowSaveModal(false);
                  setNewTemplateName('');
                  setNewTemplateDescription('');
                  setEditingTemplate(null);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTemplate}
                disabled={!newTemplateName.trim() || savingTemplate}
                className="px-4 py-2 text-sm font-medium bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
              >
                {savingTemplate && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingTemplate ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentTemplatesPanel;
