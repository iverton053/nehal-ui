import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Search,
  Plus,
  Filter,
  Grid,
  List,
  FolderTree,
  Clock,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  X,
  RefreshCw
} from 'lucide-react';
import { useKnowledgeBaseStore } from '../../stores/knowledgeBaseStore';
import { CATEGORY_INFO, STATUS_INFO } from '../../types/knowledgeBase';
import ArticleList from './ArticleList';
import ArticleEditor from './ArticleEditor';
import ArticleViewer from './ArticleViewer';
import FolderSidebar from './FolderSidebar';
import KnowledgeBaseAnalytics from './KnowledgeBaseAnalytics';

type ViewMode = 'list' | 'editor' | 'viewer' | 'analytics';

const KnowledgeBasePage: React.FC = () => {
  const {
    articles,
    folders,
    currentArticle,
    filters,
    view,
    isLoading,
    error,
    pagination,
    recentArticles,
    popularArticles,
    articlesNeedingReview,
    allTags,
    loadArticles,
    loadFolders,
    loadTags,
    loadRecentArticles,
    loadPopularArticles,
    loadArticlesNeedingReview,
    setFilters,
    clearFilters,
    setView,
    setCurrentArticle,
    clearError
  } = useKnowledgeBaseStore();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  // Initial data load
  useEffect(() => {
    loadArticles();
    loadFolders();
    loadTags();
    loadRecentArticles();
    loadPopularArticles();
    loadArticlesNeedingReview();
  }, []);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== filters.searchQuery) {
        setFilters({ ...filters, searchQuery: searchQuery || undefined });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle filter changes
  useEffect(() => {
    const newFilters = { ...filters };
    if (selectedCategory) {
      newFilters.category = [selectedCategory as any];
    } else {
      delete newFilters.category;
    }
    if (selectedStatus) {
      newFilters.status = [selectedStatus as any];
    } else {
      delete newFilters.status;
    }
    setFilters(newFilters);
  }, [selectedCategory, selectedStatus]);

  const handleCreateNew = () => {
    setCurrentArticle(undefined);
    setViewMode('editor');
  };

  const handleViewArticle = (article: any) => {
    setCurrentArticle(article);
    setViewMode('viewer');
  };

  const handleEditArticle = (article?: any) => {
    if (article) {
      setCurrentArticle(article);
    }
    setViewMode('editor');
  };

  const handleBack = () => {
    setCurrentArticle(undefined);
    setViewMode('list');
  };

  const activeFiltersCount = [
    selectedCategory,
    selectedStatus,
    filters.tags?.length,
    filters.folderId
  ].filter(Boolean).length;

  return (
    <div className="flex h-full bg-gray-900">
      {/* Sidebar */}
      <div className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Knowledge Base</h1>
              <p className="text-xs text-gray-400">SOPs & Documentation</p>
            </div>
          </div>

          <button
            onClick={handleCreateNew}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Article
          </button>
        </div>

        {/* Quick Links */}
        <div className="p-4 border-b border-gray-700">
          <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Quick Access</h3>
          <div className="space-y-1">
            <button
              onClick={() => { clearFilters(); setViewMode('list'); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <List className="w-4 h-4" />
              All Articles
              <span className="ml-auto text-xs text-gray-500">{pagination.total}</span>
            </button>
            <button
              onClick={() => setFilters({ needsReview: true })}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <AlertCircle className="w-4 h-4 text-yellow-500" />
              Needs Review
              <span className="ml-auto text-xs text-yellow-500">{articlesNeedingReview.length}</span>
            </button>
            <button
              onClick={() => setViewMode('analytics')}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <TrendingUp className="w-4 h-4" />
              Analytics
            </button>
          </div>
        </div>

        {/* Folders */}
        <FolderSidebar
          folders={folders}
          selectedFolderId={filters.folderId}
          onSelectFolder={(folderId) => setFilters({ ...filters, folderId })}
        />

        {/* Categories */}
        <div className="p-4 border-t border-gray-700">
          <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Categories</h3>
          <div className="space-y-1">
            {Object.entries(CATEGORY_INFO).map(([key, info]) => (
              <button
                key={key}
                onClick={() => setSelectedCategory(selectedCategory === key ? null : key)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${
                  selectedCategory === key
                    ? 'bg-indigo-600/20 text-indigo-400'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: info.color }}
                />
                {info.label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        {viewMode === 'list' && (
          <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search articles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-80"
                  />
                </div>

                {/* Filter Toggle */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                    showFilters || activeFiltersCount > 0
                      ? 'bg-indigo-600/20 text-indigo-400'
                      : 'text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  Filters
                  {activeFiltersCount > 0 && (
                    <span className="px-2 py-0.5 bg-indigo-600 text-white text-xs rounded-full">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>

                {activeFiltersCount > 0 && (
                  <button
                    onClick={() => {
                      setSelectedCategory(null);
                      setSelectedStatus(null);
                      clearFilters();
                    }}
                    className="text-sm text-gray-400 hover:text-white"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* View Toggle */}
                <div className="flex items-center bg-gray-700 rounded-lg p-1">
                  {[
                    { key: 'list', icon: List },
                    { key: 'grid', icon: Grid },
                    { key: 'tree', icon: FolderTree }
                  ].map(({ key, icon: Icon }) => (
                    <button
                      key={key}
                      onClick={() => setView(key as any)}
                      className={`p-2 rounded-md transition-colors ${
                        view === key
                          ? 'bg-indigo-600 text-white'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  ))}
                </div>

                {/* Refresh */}
                <button
                  onClick={() => loadArticles()}
                  disabled={isLoading}
                  className="p-2 text-gray-400 hover:text-white rounded-lg transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Filter Panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 pt-4 border-t border-gray-700"
                >
                  <div className="flex flex-wrap gap-4">
                    {/* Status Filter */}
                    <div>
                      <label className="block text-xs text-gray-500 mb-2">Status</label>
                      <div className="flex gap-2">
                        {Object.entries(STATUS_INFO).map(([key, info]) => (
                          <button
                            key={key}
                            onClick={() => setSelectedStatus(selectedStatus === key ? null : key)}
                            className={`px-3 py-1 text-sm rounded-full transition-colors ${
                              selectedStatus === key
                                ? 'text-white'
                                : 'text-gray-400 hover:text-white'
                            }`}
                            style={{
                              backgroundColor: selectedStatus === key ? info.color : 'transparent',
                              borderWidth: 1,
                              borderColor: info.color
                            }}
                          >
                            {info.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Tags */}
                    {allTags.length > 0 && (
                      <div>
                        <label className="block text-xs text-gray-500 mb-2">Popular Tags</label>
                        <div className="flex flex-wrap gap-2">
                          {allTags.slice(0, 10).map(({ tag, count }) => (
                            <button
                              key={tag}
                              onClick={() => {
                                const currentTags = filters.tags || [];
                                const newTags = currentTags.includes(tag)
                                  ? currentTags.filter(t => t !== tag)
                                  : [...currentTags, tag];
                                setFilters({ ...filters, tags: newTags.length ? newTags : undefined });
                              }}
                              className={`px-2 py-1 text-xs rounded-full transition-colors ${
                                filters.tags?.includes(tag)
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                              }`}
                            >
                              {tag} ({count})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Error Message */}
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

        {/* Content Area */}
        <div className="flex-1 overflow-auto">
          <AnimatePresence mode="wait">
            {viewMode === 'list' && (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full"
              >
                <ArticleList
                  articles={articles}
                  view={view}
                  isLoading={isLoading}
                  pagination={pagination}
                  onViewArticle={handleViewArticle}
                  onEditArticle={handleEditArticle}
                  onPageChange={(page) => loadArticles(filters, page)}
                  recentArticles={recentArticles}
                  popularArticles={popularArticles}
                />
              </motion.div>
            )}

            {viewMode === 'viewer' && currentArticle && (
              <motion.div
                key="viewer"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full"
              >
                <ArticleViewer
                  article={currentArticle}
                  onBack={handleBack}
                  onEdit={() => handleEditArticle()}
                />
              </motion.div>
            )}

            {viewMode === 'editor' && (
              <motion.div
                key="editor"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full"
              >
                <ArticleEditor
                  article={currentArticle}
                  onBack={handleBack}
                  onSave={handleBack}
                />
              </motion.div>
            )}

            {viewMode === 'analytics' && (
              <motion.div
                key="analytics"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full"
              >
                <KnowledgeBaseAnalytics onBack={() => setViewMode('list')} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBasePage;
