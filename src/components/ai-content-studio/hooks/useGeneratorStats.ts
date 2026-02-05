import { useState, useEffect, useMemo } from 'react';
import { API_BASE_URL, getAuthHeaders } from '../../../config/api';

interface GeneratorStats {
  'ad-copy': number;
  'blog-post': number;
  'script': number;
  'landing-page': number;
  'repurposer': number;
}

interface RecentGeneration {
  id: string;
  type: keyof GeneratorStats;
  title: string;
  createdAt: string;
  timeAgo: string;
}

interface UseGeneratorStatsReturn {
  stats: Partial<GeneratorStats>;
  totalGenerations: number;
  credits: number;
  recentGenerations: RecentGeneration[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

// Map backend types to frontend generator IDs
const typeMapping: Record<string, keyof GeneratorStats> = {
  'ad_copy': 'ad-copy',
  'ad-copy': 'ad-copy',
  'blog': 'blog-post',
  'blog_post': 'blog-post',
  'blog-post': 'blog-post',
  'script': 'script',
  'video_script': 'script',
  'landing_page': 'landing-page',
  'landing-page': 'landing-page',
  'repurpose': 'repurposer',
  'repurposer': 'repurposer',
  'content_repurpose': 'repurposer',
};

// Format time ago string
function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

// Get title from generation data
function getGenerationTitle(gen: any): string {
  // Try various fields that might contain a title
  if (gen.prompt?.product_name) return gen.prompt.product_name;
  if (gen.prompt?.topic) return gen.prompt.topic;
  if (gen.prompt?.title) return gen.prompt.title;
  if (gen.metadata?.product_name) return gen.metadata.product_name;

  // Fallback to type-based title
  const typeLabels: Record<string, string> = {
    'ad-copy': 'Ad Copy',
    'blog-post': 'Blog Post',
    'script': 'Video Script',
    'landing-page': 'Landing Page',
    'repurposer': 'Repurposed Content',
  };

  const mappedType = typeMapping[gen.type] || gen.type;
  return typeLabels[mappedType] || 'Content';
}

export function useGeneratorStats(): UseGeneratorStatsReturn {
  const [stats, setStats] = useState<Partial<GeneratorStats>>({});
  const [recentGenerations, setRecentGenerations] = useState<RecentGeneration[]>([]);
  const [credits, setCredits] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Fetch generation history
      const historyResponse = await fetch(
        `${API_BASE_URL}/content/history?limit=50`,
        { headers: getAuthHeaders() }
      );

      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        const generations = historyData.data?.generations || historyData.generations || [];

        // Calculate stats by type
        const newStats: Partial<GeneratorStats> = {};
        const recent: RecentGeneration[] = [];

        generations.forEach((gen: any) => {
          const mappedType = typeMapping[gen.type] || gen.type;
          if (mappedType in newStats || ['ad-copy', 'blog-post', 'script', 'landing-page', 'repurposer'].includes(mappedType)) {
            newStats[mappedType as keyof GeneratorStats] = (newStats[mappedType as keyof GeneratorStats] || 0) + 1;
          }

          // Add to recent if within last 10
          if (recent.length < 10) {
            recent.push({
              id: gen._id || gen.id || gen.jobId,
              type: mappedType as keyof GeneratorStats,
              title: getGenerationTitle(gen),
              createdAt: gen.createdAt,
              timeAgo: formatTimeAgo(new Date(gen.createdAt)),
            });
          }
        });

        setStats(newStats);
        setRecentGenerations(recent);
      }

      // Fetch credits from usage endpoint
      const creditsResponse = await fetch(
        `${API_BASE_URL}/usage/credits`,
        { headers: getAuthHeaders() }
      );

      if (creditsResponse.ok) {
        const creditsData = await creditsResponse.json();
        // Handle various response formats
        const balance = creditsData.data?.remaining ||
                       creditsData.data?.balance ||
                       creditsData.remaining ||
                       creditsData.balance ||
                       creditsData.data?.credits?.remaining ||
                       0;
        setCredits(balance);
      }
    } catch (err) {
      console.error('Error fetching generator stats:', err);
      setError('Failed to load stats');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const totalGenerations = useMemo(() => {
    return Object.values(stats).reduce((sum, count) => sum + (count || 0), 0);
  }, [stats]);

  return {
    stats,
    totalGenerations,
    credits,
    recentGenerations,
    isLoading,
    error,
    refetch: fetchStats,
  };
}

export default useGeneratorStats;
