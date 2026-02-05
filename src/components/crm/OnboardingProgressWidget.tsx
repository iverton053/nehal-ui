import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Play,
  Pause,
  UserPlus,
  RefreshCw,
  ArrowUpRight
} from 'lucide-react';

interface OnboardingStats {
  total: number;
  inProgress: number;
  completed: number;
  stalled: number;
  avgCompletionTime: number;
  avgHealthScore: number;
}

interface OnboardingRecord {
  id: string;
  status: string;
  currentPhase: number;
  totalPhases: number;
  healthScore: number;
  lastActivityAt: string;
  clientData: {
    name: string;
    company: string;
    serviceType: string;
  };
}

interface OnboardingProgressWidgetProps {
  onViewAll?: () => void;
  onNewClient?: () => void;
  compact?: boolean;
}

const OnboardingProgressWidget: React.FC<OnboardingProgressWidgetProps> = ({
  onViewAll,
  onNewClient,
  compact = false
}) => {
  const [stats, setStats] = useState<OnboardingStats | null>(null);
  const [recentOnboardings, setRecentOnboardings] = useState<OnboardingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, onboardingsRes] = await Promise.all([
        fetch('/api/crm/onboarding/stats', { credentials: 'include' }),
        fetch('/api/crm/onboarding?limit=5', { credentials: 'include' })
      ]);

      const statsData = await statsRes.json();
      const onboardingsData = await onboardingsRes.json();

      if (statsData.success) {
        setStats(statsData.data);
      }
      if (onboardingsData.success) {
        setRecentOnboardings(onboardingsData.data);
      }
    } catch (err) {
      console.error('Failed to fetch onboarding data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'in_progress': return <Play className="w-4 h-4 text-blue-400" />;
      case 'stalled': return <AlertCircle className="w-4 h-4 text-orange-400" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 70) return 'text-green-400';
    if (score >= 40) return 'text-yellow-400';
    return 'text-red-400';
  };

  if (loading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-700 rounded w-1/3"></div>
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-16 bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-4"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-medium text-white">Onboarding</span>
          </div>
          {onViewAll && (
            <button
              onClick={onViewAll}
              className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
            >
              View all
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-white">{stats?.inProgress || 0}</span>
              <span className="text-sm text-gray-400">active</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                <span className="text-xs text-gray-400">{stats?.completed || 0} done</span>
              </div>
              {(stats?.stalled || 0) > 0 && (
                <div className="flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 text-orange-400" />
                  <span className="text-xs text-orange-400">{stats.stalled} stalled</span>
                </div>
              )}
            </div>
          </div>

          {onNewClient && (
            <button
              onClick={onNewClient}
              className="p-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-lg text-purple-400 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Client Onboarding</h3>
            <p className="text-sm text-gray-400">Track onboarding progress</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
          {onNewClient && (
            <button
              onClick={onNewClient}
              className="px-3 py-1.5 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg text-white text-sm font-medium transition-all flex items-center gap-1"
            >
              <UserPlus className="w-3 h-3" />
              New
            </button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-400">Total</span>
              <Users className="w-3 h-3 text-gray-400" />
            </div>
            <p className="text-xl font-bold text-white">{stats.total}</p>
          </div>
          <div className="bg-blue-500/10 rounded-lg p-3 border border-blue-500/20">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-blue-400">In Progress</span>
              <Play className="w-3 h-3 text-blue-400" />
            </div>
            <p className="text-xl font-bold text-blue-400">{stats.inProgress}</p>
          </div>
          <div className="bg-green-500/10 rounded-lg p-3 border border-green-500/20">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-green-400">Completed</span>
              <CheckCircle2 className="w-3 h-3 text-green-400" />
            </div>
            <p className="text-xl font-bold text-green-400">{stats.completed}</p>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-400">Avg Health</span>
              <TrendingUp className="w-3 h-3 text-gray-400" />
            </div>
            <p className={`text-xl font-bold ${getHealthColor(stats.avgHealthScore)}`}>
              {stats.avgHealthScore}%
            </p>
          </div>
        </div>
      )}

      {/* Recent Onboardings */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-medium text-gray-300">Recent Onboardings</h4>
          {onViewAll && (
            <button
              onClick={onViewAll}
              className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
            >
              View all
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {recentOnboardings.length === 0 ? (
          <div className="text-center py-6">
            <Users className="w-8 h-8 text-gray-600 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No onboardings yet</p>
            {onNewClient && (
              <button
                onClick={onNewClient}
                className="mt-2 text-sm text-purple-400 hover:text-purple-300"
              >
                Add your first client
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {recentOnboardings.map((onboarding) => (
              <div
                key={onboarding.id}
                className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg hover:bg-gray-700/50 transition-colors cursor-pointer"
                onClick={onViewAll}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-medium">
                    {onboarding.clientData?.name?.charAt(0) || '?'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{onboarding.clientData?.name}</p>
                    <p className="text-xs text-gray-400">{onboarding.clientData?.company}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-1">
                    {[1, 2, 3, 4].map((phase) => (
                      <div
                        key={phase}
                        className={`w-4 h-1 rounded-full ${
                          phase <= onboarding.currentPhase ? 'bg-purple-500' : 'bg-gray-600'
                        }`}
                      />
                    ))}
                  </div>
                  {getStatusIcon(onboarding.status)}
                  <span className={`text-sm font-medium ${getHealthColor(onboarding.healthScore)}`}>
                    {onboarding.healthScore}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stalled Warning */}
      {stats && stats.stalled > 0 && (
        <div className="mt-4 p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0" />
          <div>
            <p className="text-sm text-orange-400 font-medium">
              {stats.stalled} onboarding{stats.stalled > 1 ? 's' : ''} stalled
            </p>
            <p className="text-xs text-orange-300/70">
              Review and follow up to keep clients engaged
            </p>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default OnboardingProgressWidget;
