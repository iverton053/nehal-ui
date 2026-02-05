import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Save,
  Eye,
  X,
  Plus,
  Tag,
  Folder,
  Globe,
  Lock,
  Users,
  Building,
  Loader,
  AlertCircle
} from 'lucide-react';
import { useKnowledgeBaseStore } from '../../stores/knowledgeBaseStore';
import {
  KnowledgeArticle,
  ArticleCategory,
  ArticleVisibility,
  ArticleStatus,
  CATEGORY_INFO,
  VISIBILITY_INFO
} from '../../types/knowledgeBase';
import { sanitizeHTML } from '../../utils/sanitize';

interface ArticleEditorProps {
  article?: KnowledgeArticle;
  onBack: () => void;
  onSave: () => void;
}

const ArticleEditor: React.FC<ArticleEditorProps> = ({ article, onBack, onSave }) => {
  const {
    folders,
    isSaving,
    error,
    createArticle,
    updateArticle,
    setHasUnsavedChanges,
    clearError
  } = useKnowledgeBaseStore();

  const [title, setTitle] = useState(article?.title || '');
  const [content, setContent] = useState(article?.content || '');
  const [excerpt, setExcerpt] = useState(article?.excerpt || '');
  const [category, setCategory] = useState<ArticleCategory>(article?.category || 'guide');
  const [visibility, setVisibility] = useState<ArticleVisibility>(article?.visibility || 'team');
  const [status, setStatus] = useState<ArticleStatus>(article?.status || 'draft');
  const [tags, setTags] = useState<string[]>(article?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [folderId, setFolderId] = useState(article?.folderId || '');
  const [reviewIntervalDays, setReviewIntervalDays] = useState(article?.reviewIntervalDays || 90);
  const [changes, setChanges] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const isEditing = !!article;

  // Track unsaved changes
  useEffect(() => {
    const hasChanges = isEditing
      ? title !== article.title ||
        content !== article.content ||
        excerpt !== article.excerpt ||
        category !== article.category ||
        visibility !== article.visibility ||
        status !== article.status ||
        JSON.stringify(tags) !== JSON.stringify(article.tags)
      : title.length > 0 || content.length > 0;

    setHasUnsavedChanges(hasChanges);
  }, [title, content, excerpt, category, visibility, status, tags, article, isEditing]);

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSave = async (saveStatus?: ArticleStatus) => {
    if (!title.trim() || !content.trim()) {
      return;
    }

    const finalStatus = saveStatus || status;

    try {
      const data = {
        title: title.trim(),
        content: content.trim(),
        excerpt: excerpt.trim() || undefined,
        category,
        visibility,
        status: finalStatus,
        tags,
        folderId: folderId || undefined,
        reviewIntervalDays,
        changes: isEditing ? (changes || 'Updated content') : undefined
      };

      if (isEditing && article) {
        await updateArticle(article.id, data);
      } else {
        await createArticle(data);
      }

      onSave();
    } catch (err) {
      // Error is handled by store
    }
  };

  const VisibilityIcon = {
    private: Lock,
    team: Users,
    client: Building,
    public: Globe
  }[visibility];

  return (
    <div className="h-full flex flex-col bg-gray-900">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-white">
                {isEditing ? 'Edit Article' : 'New Article'}
              </h1>
              {isEditing && article && (
                <p className="text-sm text-gray-400">
                  Version {article.version} - Last updated {new Date(article.updatedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                showPreview
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <Eye className="w-4 h-4" />
              Preview
            </button>

            <button
              onClick={() => handleSave('draft')}
              disabled={isSaving || !title.trim() || !content.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save Draft
            </button>

            <button
              onClick={() => handleSave('published')}
              disabled={isSaving || !title.trim() || !content.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Publish
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-6 mt-4 p-4 bg-red-500/10 border border-red-500/50 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2 text-red-400">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
          <button onClick={clearError} className="text-red-400 hover:text-red-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Editor */}
            <div className="lg:col-span-2 space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter article title..."
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-lg"
                />
              </div>

              {/* Excerpt */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Excerpt
                  <span className="text-gray-500 font-normal ml-2">(Brief summary)</span>
                </label>
                <textarea
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="A brief summary of the article..."
                  rows={2}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              {/* Content */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Content <span className="text-red-400">*</span>
                  <span className="text-gray-500 font-normal ml-2">(Supports Markdown)</span>
                </label>
                {showPreview ? (
                  <div
                    className="w-full min-h-[400px] px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-300 prose prose-invert max-w-none overflow-auto"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHTML(content
                        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
                        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
                        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
                        .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
                        .replace(/\*(.*)\*/gim, '<em>$1</em>')
                        .replace(/`(.*)`/gim, '<code>$1</code>')
                        .replace(/\n/gim, '<br>'))
                    }}
                  />
                ) : (
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write your article content here...

# Heading 1
## Heading 2
### Heading 3

**Bold text** and *italic text*

- Bullet point
- Another point

1. Numbered list
2. Second item"
                    rows={20}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm resize-none"
                  />
                )}
              </div>

              {/* Change Description (for edits) */}
              {isEditing && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Change Description
                    <span className="text-gray-500 font-normal ml-2">(What did you update?)</span>
                  </label>
                  <input
                    type="text"
                    value={changes}
                    onChange={(e) => setChanges(e.target.value)}
                    placeholder="e.g., Updated step 3 with new screenshots"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Category */}
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <label className="block text-sm font-medium text-gray-300 mb-3">Category</label>
                <div className="space-y-2">
                  {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                    <button
                      key={key}
                      onClick={() => setCategory(key as ArticleCategory)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left ${
                        category === key
                          ? 'bg-indigo-600/20 border border-indigo-500'
                          : 'hover:bg-gray-700 border border-transparent'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: info.color }}
                      />
                      <div>
                        <p className="text-sm text-white">{info.label}</p>
                        <p className="text-xs text-gray-500">{info.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Visibility */}
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <label className="block text-sm font-medium text-gray-300 mb-3">Visibility</label>
                <div className="space-y-2">
                  {Object.entries(VISIBILITY_INFO).map(([key, info]) => {
                    const Icon = { private: Lock, team: Users, client: Building, public: Globe }[key];
                    return (
                      <button
                        key={key}
                        onClick={() => setVisibility(key as ArticleVisibility)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left ${
                          visibility === key
                            ? 'bg-indigo-600/20 border border-indigo-500'
                            : 'hover:bg-gray-700 border border-transparent'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-white">{info.label}</p>
                          <p className="text-xs text-gray-500">{info.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Folder */}
              {folders.length > 0 && (
                <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                  <label className="block text-sm font-medium text-gray-300 mb-3">
                    <Folder className="w-4 h-4 inline mr-2" />
                    Folder
                  </label>
                  <select
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">No folder</option>
                    {folders.map(folder => (
                      <option key={folder.id} value={folder.id}>{folder.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Tags */}
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  <Tag className="w-4 h-4 inline mr-2" />
                  Tags
                </label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                    placeholder="Add tag..."
                    className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                  <button
                    onClick={handleAddTag}
                    className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {tags.map(tag => (
                    <span
                      key={tag}
                      className="flex items-center gap-1 px-2 py-1 bg-gray-700 text-gray-300 rounded-full text-sm"
                    >
                      {tag}
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="text-gray-500 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Review Interval */}
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Review Interval (days)
                </label>
                <input
                  type="number"
                  value={reviewIntervalDays}
                  onChange={(e) => setReviewIntervalDays(parseInt(e.target.value) || 90)}
                  min={0}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Set to 0 to disable review reminders
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArticleEditor;
