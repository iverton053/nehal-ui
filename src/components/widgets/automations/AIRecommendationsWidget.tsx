import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '../../Icon';
import { useWidgetDefaultsStore } from '../../../stores/widgetDefaultsStore';
import { getAuthToken } from '../../../utils/authStorage';

interface Recommendation {
  category: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  impact: string;
  effort: string;
}

const AIRecommendationsWidget: React.FC = () => {
  const { defaults } = useWidgetDefaultsStore();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Recommendation[] | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [formData, setFormData] = useState({
    businessType: defaults.industry,
    focus: 'growth'
  });

  useEffect(() => {
    generateRecommendations(formData);
  }, []);

  const [error, setError] = useState<string | null>(null);

  const generateRecommendations = async (data: typeof formData) => {
    setLoading(true);
    setError(null);
    try {
      const API_URL = '';
      const token = getAuthToken();
      const response = await fetch(`${API_URL}/api/analytics/ai-recommendations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          business_type: data.businessType,
          focus: data.focus,
          industry: data.businessType,
          goals: [data.focus]
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate recommendations');
      }

      const responseData = await response.json();

      if (responseData.success && responseData.data) {
        // Transform API response to expected format
        const recommendations: Recommendation[] = (Array.isArray(responseData.data) ? responseData.data : []).map((rec: any) => ({
          category: rec.category || 'General',
          title: rec.title || rec.name || 'Recommendation',
          description: rec.description || rec.content || '',
          priority: rec.priority || 'medium',
          impact: rec.impact || 'Medium',
          effort: rec.effort || 'Medium'
        }));
        setResult(recommendations.length > 0 ? recommendations : generateFallbackRecommendations(data));
      } else {
        // Use fallback recommendations if API returns empty
        setResult(generateFallbackRecommendations(data));
      }
    } catch (err: any) {
      console.error('AI Recommendations error:', err);
      setError(err.message || 'Failed to generate recommendations');
      // Use fallback recommendations on error
      setResult(generateFallbackRecommendations(data));
    } finally {
      setLoading(false);
    }
  };

  // Fallback recommendations when API is unavailable
  const generateFallbackRecommendations = (data: typeof formData): Recommendation[] => {
    return [
      {
        category: 'SEO',
        title: 'Improve Page Load Speed',
        description: `Your ${data.businessType.toLowerCase()} website could benefit from optimizing images and implementing lazy loading to improve Core Web Vitals.`,
        priority: 'high',
        impact: 'High',
        effort: 'Medium'
      },
      {
        category: 'Content',
        title: 'Create Industry-Specific Content Hub',
        description: `Build a comprehensive resource center focused on ${defaults.targetKeywords.slice(0, 2).join(' and ')} to establish thought leadership.`,
        priority: 'high',
        impact: 'High',
        effort: 'High'
      },
      {
        category: 'Social Media',
        title: 'Leverage Video Content',
        description: 'Short-form video content on Instagram Reels is driving 3x more engagement in your industry.',
        priority: 'medium',
        impact: 'Medium',
        effort: 'Medium'
      },
      {
        category: 'Email Marketing',
        title: 'Implement Segmentation',
        description: 'Segment your email list by customer behavior to improve open rates by 25-30%.',
        priority: 'medium',
        impact: 'High',
        effort: 'Low'
      },
      {
        category: 'Conversion',
        title: 'Add Live Chat Support',
        description: 'Real-time chat can increase conversions by up to 40% for service-based businesses.',
        priority: 'high',
        impact: 'High',
        effort: 'Low'
      },
      {
        category: 'Analytics',
        title: 'Set Up Enhanced Tracking',
        description: 'Implement event tracking for key user interactions to better understand customer journey.',
        priority: 'low',
        impact: 'Medium',
        effort: 'Medium'
      }
    ];
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    generateRecommendations(formData);
    setShowCustomForm(false);
  };

  const getPriorityColor = (priority: string) => {
    if (priority === 'high') return 'bg-red-600/20 text-red-400 border-red-500/30';
    if (priority === 'medium') return 'bg-yellow-600/20 text-yellow-400 border-yellow-500/30';
    return 'bg-blue-600/20 text-blue-400 border-blue-500/30';
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      SEO: 'Search',
      Content: 'FileText',
      'Social Media': 'Share2',
      'Email Marketing': 'Mail',
      Conversion: 'TrendingUp',
      Analytics: 'BarChart2'
    };
    return icons[category] || 'Lightbulb';
  };

  return (
    <div className="relative min-h-[500px] flex flex-col">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-fuchsia-500/20">
        <div>
          <h3 className="text-lg font-bold text-white">AI Recommendations</h3>
          <p className="text-xs text-gray-400 mt-1">Personalized growth strategies</p>
        </div>
        <button
          onClick={() => setShowCustomForm(!showCustomForm)}
          className="px-4 py-2 bg-fuchsia-600/20 hover:bg-fuchsia-600/30 border border-fuchsia-500/30 rounded-lg text-fuchsia-300 text-sm font-medium transition-all flex items-center gap-2"
        >
          <Icon name="Settings" className="w-4 h-4" />
          Customize
        </button>
      </div>

      <AnimatePresence>
        {showCustomForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 rounded-lg p-6 flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-gray-900 border border-fuchsia-500/30 rounded-xl p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-white font-semibold">Customize</h4>
                <button onClick={() => setShowCustomForm(false)} className="text-gray-400 hover:text-white">
                  <Icon name="X" className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Business Type</label>
                  <input
                    type="text"
                    value={formData.businessType}
                    onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm"
                    placeholder="Marketing Agency"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Focus Area</label>
                  <select
                    value={formData.focus}
                    onChange={(e) => setFormData({ ...formData, focus: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm"
                  >
                    <option value="growth">Growth</option>
                    <option value="conversion">Conversion</option>
                    <option value="engagement">Engagement</option>
                    <option value="retention">Retention</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-gradient-to-r from-fuchsia-600 to-fuchsia-700 text-white rounded-lg text-sm font-medium hover:from-fuchsia-700 hover:to-fuchsia-800 transition-all"
                >
                  Get Recommendations
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-fuchsia-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400 text-sm">Generating AI recommendations...</p>
          </div>
        </div>
      )}

      {!loading && result && (
        <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-2">
          {result.map((rec, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 bg-gray-800/40 border border-gray-700/50 rounded-xl hover:border-fuchsia-500/30 transition-colors"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2 bg-fuchsia-600/20 rounded-lg">
                  <Icon name={getCategoryIcon(rec.category) as any} className="w-4 h-4 text-fuchsia-400" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-400">{rec.category}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${getPriorityColor(rec.priority)}`}>
                      {rec.priority}
                    </span>
                  </div>
                  <h5 className="text-sm font-semibold text-white mb-2">{rec.title}</h5>
                  <p className="text-xs text-gray-400 leading-relaxed">{rec.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 pt-3 border-t border-gray-700/50 text-xs">
                <div className="flex items-center gap-1">
                  <Icon name="Zap" className="w-3 h-3 text-yellow-400" />
                  <span className="text-gray-400">Impact: <span className="text-white font-medium">{rec.impact}</span></span>
                </div>
                <div className="flex items-center gap-1">
                  <Icon name="Clock" className="w-3 h-3 text-blue-400" />
                  <span className="text-gray-400">Effort: <span className="text-white font-medium">{rec.effort}</span></span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(15, 15, 35, 0.4); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: linear-gradient(135deg, #d946ef, #f0abfc); border-radius: 3px; }
      `}</style>
    </div>
  );
};

export default AIRecommendationsWidget;
