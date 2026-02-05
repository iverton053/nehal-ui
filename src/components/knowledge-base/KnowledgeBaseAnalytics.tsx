import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  FileText,
  Eye,
  ThumbsUp,
  AlertCircle,
  TrendingUp,
  Users,
  Calendar,
  BarChart3
} from 'lucide-react';
import { useKnowledgeBaseStore } from '../../stores/knowledgeBaseStore';
import { CATEGORY_INFO, STATUS_INFO } from '../../types/knowledgeBase';

interface KnowledgeBaseAnalyticsProps {
  onBack: () => void;
}

const KnowledgeBaseAnalytics: React.FC<KnowledgeBaseAnalyticsProps> = ({ onBack }) => {
  const { analytics, loadAnalytics, isLoading } = useKnowledgeBaseStore();

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (isLoading || !analytics) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-400">Loading analytics...</div>
      </div>
    );
  }

  const StatCard = ({
    icon: Icon,
    label,
    value,
    color,
    subtext
  }: {
    icon: any;
    label: string;
    value: number | string;
    color: string;
    subtext?: string;
  }) => (
    <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
      <div className="flex items-center gap-4">
        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}20` }}
        >
          <Icon className="w-6 h-6" style={{ color }} />
        </div>
        <div>
          <p className="text-2xl font-bold text-white">{value}</p>
          <p className="text-sm text-gray-400">{label}</p>
          {subtext && <p className="text-xs text-gray-500">{subtext}</p>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full overflow-auto bg-gray-900">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-white">Knowledge Base Analytics</h1>
            <p className="text-sm text-gray-400">Insights into your documentation</p>
          </div>
        </div>
      </div>

      <div className="p-6 max-w-7xl mx-auto">
        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={FileText}
            label="Total Articles"
            value={analytics.totalArticles}
            color="#3B82F6"
          />
          <StatCard
            icon={Eye}
            label="Total Views"
            value={analytics.totalViews?.toLocaleString() || 0}
            color="#10B981"
          />
          <StatCard
            icon={AlertCircle}
            label="Needs Review"
            value={analytics.articlesNeedingReview}
            color="#F59E0B"
            subtext="Past due date"
          />
          <StatCard
            icon={Calendar}
            label="Updated This Month"
            value={analytics.articlesUpdatedThisMonth || 0}
            color="#8B5CF6"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* By Category */}
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              Articles by Category
            </h3>
            <div className="space-y-3">
              {Object.entries(analytics.articlesByCategory || {}).map(([category, count]) => {
                const info = CATEGORY_INFO[category as keyof typeof CATEGORY_INFO];
                const percentage = analytics.totalArticles > 0
                  ? Math.round((count / analytics.totalArticles) * 100)
                  : 0;
                return (
                  <div key={category} className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: info?.color || '#6B7280' }}
                    />
                    <span className="text-gray-300 flex-1">{info?.label || category}</span>
                    <span className="text-gray-400 text-sm">{count}</span>
                    <div className="w-24 bg-gray-700 rounded-full h-2">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: info?.color || '#6B7280'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* By Status */}
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              Articles by Status
            </h3>
            <div className="space-y-3">
              {Object.entries(analytics.articlesByStatus || {}).map(([status, count]) => {
                const info = STATUS_INFO[status as keyof typeof STATUS_INFO];
                const percentage = analytics.totalArticles > 0
                  ? Math.round((count / analytics.totalArticles) * 100)
                  : 0;
                return (
                  <div key={status} className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: info?.color || '#6B7280' }}
                    />
                    <span className="text-gray-300 flex-1">{info?.label || status}</span>
                    <span className="text-gray-400 text-sm">{count}</span>
                    <div className="w-24 bg-gray-700 rounded-full h-2">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: info?.color || '#6B7280'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Most Viewed */}
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-400" />
              Most Viewed Articles
            </h3>
            {analytics.mostViewedArticles?.length > 0 ? (
              <div className="space-y-3">
                {analytics.mostViewedArticles.map((article, index) => (
                  <div key={article.id} className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-xs text-gray-400">
                      {index + 1}
                    </span>
                    <span className="text-gray-300 flex-1 truncate">{article.title}</span>
                    <span className="text-gray-400 text-sm flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {article.viewCount}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No data yet</p>
            )}
          </div>

          {/* Most Helpful */}
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
              <ThumbsUp className="w-5 h-5 text-blue-400" />
              Most Helpful Articles
            </h3>
            {analytics.mostHelpfulArticles?.length > 0 ? (
              <div className="space-y-3">
                {analytics.mostHelpfulArticles.map((article, index) => (
                  <div key={article.id} className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-xs text-gray-400">
                      {index + 1}
                    </span>
                    <span className="text-gray-300 flex-1 truncate">{article.title}</span>
                    <span className="text-green-400 text-sm">
                      {article.helpfulPercentage}% helpful
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No data yet</p>
            )}
          </div>
        </div>

        {/* Tag Cloud */}
        {analytics.tagCloud && analytics.tagCloud.length > 0 && (
          <div className="mt-6 bg-gray-800 rounded-lg border border-gray-700 p-6">
            <h3 className="text-lg font-medium text-white mb-4">Popular Tags</h3>
            <div className="flex flex-wrap gap-2">
              {analytics.tagCloud.map(({ tag, count }) => (
                <span
                  key={tag}
                  className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm"
                  style={{
                    fontSize: `${Math.min(Math.max(12, 12 + count * 2), 20)}px`
                  }}
                >
                  {tag}
                  <span className="ml-1 text-gray-500">({count})</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Activity Timeline */}
        {analytics.activityTimeline && analytics.activityTimeline.length > 0 && (
          <div className="mt-6 bg-gray-800 rounded-lg border border-gray-700 p-6">
            <h3 className="text-lg font-medium text-white mb-4">Recent Activity</h3>
            <div className="h-48 flex items-end gap-1">
              {analytics.activityTimeline.slice(-30).map((day, index) => {
                const maxUpdated = Math.max(...analytics.activityTimeline.map(d => d.updated || 0));
                const height = maxUpdated > 0 ? ((day.updated || 0) / maxUpdated) * 100 : 0;
                return (
                  <div
                    key={day.date}
                    className="flex-1 bg-indigo-600 rounded-t"
                    style={{ height: `${Math.max(height, 5)}%` }}
                    title={`${day.date}: ${day.updated} updates`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between mt-2 text-xs text-gray-500">
              <span>30 days ago</span>
              <span>Today</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBaseAnalytics;
