import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  Clock,
  Eye,
  ThumbsUp,
  ChevronRight,
  Edit,
  MoreVertical,
  Loader,
  BookOpen,
  TrendingUp,
  Link2
} from 'lucide-react';
import { KnowledgeArticle, CATEGORY_INFO, STATUS_INFO } from '../../types/knowledgeBase';
import LinkToTaskModal from './LinkToTaskModal';

interface ArticleListProps {
  articles: KnowledgeArticle[];
  view: 'grid' | 'list' | 'tree';
  isLoading: boolean;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  onViewArticle: (article: KnowledgeArticle) => void;
  onEditArticle: (article: KnowledgeArticle) => void;
  onPageChange: (page: number) => void;
  recentArticles: KnowledgeArticle[];
  popularArticles: KnowledgeArticle[];
}

const ArticleList: React.FC<ArticleListProps> = ({
  articles,
  view,
  isLoading,
  pagination,
  onViewArticle,
  onEditArticle,
  onPageChange,
  recentArticles,
  popularArticles
}) => {
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [articleToLink, setArticleToLink] = useState<KnowledgeArticle | null>(null);

  const handleLinkToTask = (article: KnowledgeArticle) => {
    setArticleToLink(article);
    setShowLinkModal(true);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTimeAgo = (date: Date | string) => {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(date);
  };

  if (isLoading && articles.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex items-center gap-3 text-gray-400">
          <Loader className="w-5 h-5 animate-spin" />
          Loading articles...
        </div>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center mb-4">
          <BookOpen className="w-8 h-8 text-gray-600" />
        </div>
        <h3 className="text-lg font-medium text-white mb-2">No articles found</h3>
        <p className="text-gray-400 max-w-md">
          Get started by creating your first article. Document your SOPs, playbooks, and guides.
        </p>
      </div>
    );
  }

  const ArticleCard = ({ article }: { article: KnowledgeArticle }) => {
    const categoryInfo = CATEGORY_INFO[article.category];
    const statusInfo = STATUS_INFO[article.status];

    return (
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition-all cursor-pointer overflow-hidden"
        onClick={() => onViewArticle(article)}
      >
        {/* Featured Image */}
        {article.featuredImage && (
          <div className="h-32 bg-gray-700 overflow-hidden">
            <img
              src={article.featuredImage}
              alt={article.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-4">
          {/* Header */}
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
              <span
                className="px-2 py-0.5 text-xs font-medium rounded"
                style={{ backgroundColor: `${categoryInfo.color}20`, color: categoryInfo.color }}
              >
                {categoryInfo.label.split(' ')[0]}
              </span>
              <span
                className="px-2 py-0.5 text-xs rounded"
                style={{ backgroundColor: `${statusInfo.color}20`, color: statusInfo.color }}
              >
                {statusInfo.label}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleLinkToTask(article);
                }}
                className="p-1 text-gray-400 hover:text-indigo-400 rounded"
                title="Link to Task"
              >
                <Link2 className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEditArticle(article);
                }}
                className="p-1 text-gray-400 hover:text-white rounded"
              >
                <Edit className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Title & Excerpt */}
          <h3 className="text-white font-medium mb-2 line-clamp-2">{article.title}</h3>
          <p className="text-gray-400 text-sm line-clamp-2 mb-3">{article.excerpt}</p>

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {article.tags.slice(0, 3).map(tag => (
                <span key={tag} className="px-2 py-0.5 bg-gray-700 text-gray-300 text-xs rounded">
                  {tag}
                </span>
              ))}
              {article.tags.length > 3 && (
                <span className="px-2 py-0.5 text-gray-500 text-xs">
                  +{article.tags.length - 3}
                </span>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {article.viewCount}
              </span>
              <span className="flex items-center gap-1">
                <ThumbsUp className="w-3 h-3" />
                {article.helpfulCount}
              </span>
            </div>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatTimeAgo(article.updatedAt)}
            </span>
          </div>
        </div>
      </motion.div>
    );
  };

  const ArticleRow = ({ article }: { article: KnowledgeArticle }) => {
    const categoryInfo = CATEGORY_INFO[article.category];
    const statusInfo = STATUS_INFO[article.status];

    return (
      <motion.div
        whileHover={{ backgroundColor: 'rgba(55, 65, 81, 0.5)' }}
        className="flex items-center px-6 py-4 border-b border-gray-700 cursor-pointer"
        onClick={() => onViewArticle(article)}
      >
        {/* Icon */}
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center mr-4"
          style={{ backgroundColor: `${categoryInfo.color}20` }}
        >
          <FileText className="w-5 h-5" style={{ color: categoryInfo.color }} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-white font-medium truncate">{article.title}</h3>
            <span
              className="px-2 py-0.5 text-xs rounded flex-shrink-0"
              style={{ backgroundColor: `${statusInfo.color}20`, color: statusInfo.color }}
            >
              {statusInfo.label}
            </span>
          </div>
          <p className="text-gray-400 text-sm truncate">{article.excerpt}</p>
        </div>

        {/* Category */}
        <div className="hidden md:block w-32 text-center">
          <span
            className="px-2 py-1 text-xs font-medium rounded"
            style={{ backgroundColor: `${categoryInfo.color}20`, color: categoryInfo.color }}
          >
            {categoryInfo.label.split(' ')[0]}
          </span>
        </div>

        {/* Stats */}
        <div className="hidden lg:flex items-center gap-4 w-32 justify-center text-gray-400 text-sm">
          <span className="flex items-center gap-1">
            <Eye className="w-4 h-4" />
            {article.viewCount}
          </span>
          <span className="flex items-center gap-1">
            <ThumbsUp className="w-4 h-4" />
            {article.helpfulCount}
          </span>
        </div>

        {/* Date */}
        <div className="hidden sm:block w-24 text-right text-gray-500 text-sm">
          {formatTimeAgo(article.updatedAt)}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 ml-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleLinkToTask(article);
            }}
            className="p-2 text-gray-400 hover:text-indigo-400 rounded-lg hover:bg-gray-700"
            title="Link to Task"
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEditArticle(article);
            }}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700"
          >
            <Edit className="w-4 h-4" />
          </button>
          <ChevronRight className="w-4 h-4 text-gray-500" />
        </div>
      </motion.div>
    );
  };

  return (
    <div className="p-6">
      {/* Quick Stats Row */}
      {(recentArticles.length > 0 || popularArticles.length > 0) && pagination.page === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Recent */}
          {recentArticles.length > 0 && (
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-medium text-white">Recently Updated</h3>
              </div>
              <div className="space-y-2">
                {recentArticles.slice(0, 3).map(article => (
                  <button
                    key={article.id}
                    onClick={() => onViewArticle(article)}
                    className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700 transition-colors text-left"
                  >
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${CATEGORY_INFO[article.category].color}20` }}
                    >
                      <FileText className="w-4 h-4" style={{ color: CATEGORY_INFO[article.category].color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{article.title}</p>
                      <p className="text-xs text-gray-500">{formatTimeAgo(article.updatedAt)}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Popular */}
          {popularArticles.length > 0 && (
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <h3 className="text-sm font-medium text-white">Most Viewed</h3>
              </div>
              <div className="space-y-2">
                {popularArticles.slice(0, 3).map(article => (
                  <button
                    key={article.id}
                    onClick={() => onViewArticle(article)}
                    className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700 transition-colors text-left"
                  >
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${CATEGORY_INFO[article.category].color}20` }}
                    >
                      <FileText className="w-4 h-4" style={{ color: CATEGORY_INFO[article.category].color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{article.title}</p>
                      <p className="text-xs text-gray-500">{article.viewCount} views</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Articles */}
      {view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {articles.map(article => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      ) : (
        <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          {/* Header */}
          <div className="flex items-center px-6 py-3 bg-gray-750 border-b border-gray-700 text-xs font-medium text-gray-400 uppercase tracking-wider">
            <div className="flex-1">Article</div>
            <div className="hidden md:block w-32 text-center">Category</div>
            <div className="hidden lg:block w-32 text-center">Stats</div>
            <div className="hidden sm:block w-24 text-right">Updated</div>
            <div className="w-20"></div>
          </div>

          {/* Rows */}
          {articles.map(article => (
            <ArticleRow key={article.id} article={article} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-sm text-gray-400">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} articles
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
              className="px-3 py-1 bg-gray-700 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600"
            >
              Previous
            </button>
            {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
              let pageNum;
              if (pagination.pages <= 5) {
                pageNum = i + 1;
              } else if (pagination.page <= 3) {
                pageNum = i + 1;
              } else if (pagination.page >= pagination.pages - 2) {
                pageNum = pagination.pages - 4 + i;
              } else {
                pageNum = pagination.page - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  className={`px-3 py-1 rounded ${
                    pagination.page === pageNum
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-700 text-white hover:bg-gray-600'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={pagination.page === pagination.pages}
              className="px-3 py-1 bg-gray-700 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Link to Task Modal */}
      {articleToLink && (
        <LinkToTaskModal
          isOpen={showLinkModal}
          onClose={() => {
            setShowLinkModal(false);
            setArticleToLink(null);
          }}
          article={articleToLink}
        />
      )}
    </div>
  );
};

export default ArticleList;
