import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu,
  Globe,
  Loader2,
  ChevronDown,
  ChevronUp,
  Code,
  BarChart3,
  Shield,
  Zap,
  ExternalLink,
  AlertTriangle,
  CheckCircle,
  Building,
  Server,
  Megaphone,
  CreditCard,
  MessageSquare,
  Type,
  Image,
  Settings
} from 'lucide-react';

// Comprehensive interface matching n8n output
interface TechStackResult {
  success: boolean;
  summary: {
    totalDomains: number;
    successfulDomains: number;
    failedDomains: number;
    industry: string;
    analysisTimestamp: string;
    totalTechnologies: number;
    uniqueTechnologies: number;
  };
  cmsDistribution: Record<string, number>;
  analyticsDistribution: Record<string, number>;
  adNetworksDistribution: Record<string, number>;
  categoryDistribution: Record<string, number>;
  frameworkDistribution: Record<string, number>;
  domainDetails: Array<{
    domain: string;
    industry: string;
    requestId: string;
    timestamp: string;
    technologies: Array<{
      name: string;
      category: string;
      group?: string;
      subcategory?: string;
      source: string;
      confidence: string;
      version?: string;
      live?: number;
      dead?: number;
      firstDetected?: string;
      lastDetected?: string;
    }>;
    cms: {
      name: string;
      category: string;
      source: string;
      confidence: string;
    } | null;
    analytics: Array<{ name: string; category: string; confidence: string }>;
    adNetworks: Array<{ name: string; category: string; confidence: string }>;
    ecommerce: Array<{ name: string; category: string; confidence: string }>;
    hosting: Array<{ name: string; category: string }>;
    frameworks: Array<{ name: string; category: string; version?: string }>;
    libraries: Array<{ name: string; category: string }>;
    plugins: Array<{ name: string; category: string }>;
    payments: Array<{ name: string; category: string }>;
    marketing: Array<{ name: string; category: string }>;
    support: Array<{ name: string; category: string }>;
    security: Array<{ name: string; category: string }>;
    fonts: Array<{ name: string; category: string }>;
    media: Array<{ name: string; category: string }>;
    wordpressDetails: {
      detected: boolean;
      version: string | null;
      theme: string | null;
      plugins: string[];
    } | null;
    metadata: {
      title: string;
      description: string;
      ogTitle: string;
      ogDescription: string;
      ogImage: string;
      generator?: string;
      generatorVersion?: string;
    };
    summary: {
      totalTechnologies: number;
      hasCMS: boolean;
      analyticsCount: number;
      adNetworksCount: number;
      ecommerceCount: number;
      frameworksCount: number;
      hostingCount: number;
      librariesCount: number;
      pluginsCount: number;
      paymentsCount: number;
      marketingCount: number;
      supportCount: number;
      securityCount: number;
      fontsCount: number;
      mediaCount: number;
      hasWordPress: boolean;
      hasStructuredData: boolean;
      dataSourcesUsed: string[];
      hasErrors: boolean;
      errorCount: number;
    };
    errors: Array<{ source: string; message: string; timestamp: string }>;
    dataSources: {
      builtwith: boolean;
      scraper: boolean;
    };
  }>;
  technologyRanking: Record<string, number>;
  visualizations: {
    cmsChart: {
      type: string;
      title: string;
      data: Array<{ cms: string; count: number; percentage: number }>;
    };
    analyticsChart: {
      type: string;
      title: string;
      data: Array<{ tool: string; count: number; percentage: number }>;
    };
    categoryChart: {
      type: string;
      title: string;
      data: Array<{ category: string; count: number }>;
    };
    topTechnologies: {
      type: string;
      title: string;
      data: Array<{ rank: number; technology: string; count: number; adoptionRate: string }>;
    };
  };
  metadata: {
    generatedBy: string;
    apiVersion: string;
    dataSources: string[];
    responseTime: string;
  };
  errors?: Array<{ domain: string; errors: Array<{ source: string; message: string }> }>;
}

const TechStackAnalyzerWidget: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TechStackResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [showCustomForm, setShowCustomForm] = useState(true);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    technologies: true,
    wordpress: false,
    metadata: false,
  });
  const [formData, setFormData] = useState({
    competitorDomain: '',
    industry: ''
  });

  // n8n webhook URL
  const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || 'https://mustan-kalu.app.n8n.cloud/webhook/tech-stack-detector';

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const fetchAnalysis = async (data: typeof formData) => {
    if (!data.competitorDomain) {
      setError('Please enter a competitor domain');
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage('Initializing tech stack analysis...');

    // Status messages
    const statusMessages = [
      'Connecting to analysis servers...',
      'Fetching domain information...',
      'Analyzing HTML structure...',
      'Detecting CMS and frameworks...',
      'Identifying analytics tools...',
      'Scanning for plugins and widgets...',
      'Compiling technology report...',
    ];

    let statusIndex = 0;
    const statusInterval = setInterval(() => {
      if (statusIndex < statusMessages.length) {
        setStatusMessage(statusMessages[statusIndex]);
        statusIndex++;
      }
    }, 5000);

    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          competitorDomain: data.competitorDomain,
          industry: data.industry || 'General'
        })
      });

      clearInterval(statusInterval);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to analyze tech stack');
      }

      const responseData = await response.json();

      // Handle array response (n8n returns array)
      const resultData = Array.isArray(responseData) ? responseData[0] : responseData;

      if (resultData.success !== false) {
        setResult(resultData);
        setShowCustomForm(false);
        setStatusMessage('');
      } else {
        throw new Error(resultData.error || 'Analysis failed');
      }
    } catch (err: any) {
      clearInterval(statusInterval);
      console.error('Tech stack analysis failed:', err);
      setError(err.message || 'Failed to analyze tech stack. Please try again.');
      setStatusMessage('');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAnalysis(formData);
  };

  const getCategoryIcon = (category: string) => {
    const cat = category.toLowerCase();
    if (cat.includes('cms')) return <Code className="w-4 h-4" />;
    if (cat.includes('analytics')) return <BarChart3 className="w-4 h-4" />;
    if (cat.includes('security')) return <Shield className="w-4 h-4" />;
    if (cat.includes('hosting') || cat.includes('cdn')) return <Server className="w-4 h-4" />;
    if (cat.includes('advertising')) return <Megaphone className="w-4 h-4" />;
    if (cat.includes('payment')) return <CreditCard className="w-4 h-4" />;
    if (cat.includes('marketing') || cat.includes('support')) return <MessageSquare className="w-4 h-4" />;
    if (cat.includes('font')) return <Type className="w-4 h-4" />;
    if (cat.includes('media')) return <Image className="w-4 h-4" />;
    return <Cpu className="w-4 h-4" />;
  };

  const getCategoryColor = (category: string) => {
    const cat = category.toLowerCase();
    if (cat.includes('cms')) return 'text-purple-400 bg-purple-600/20 border-purple-500/30';
    if (cat.includes('analytics')) return 'text-blue-400 bg-blue-600/20 border-blue-500/30';
    if (cat.includes('security')) return 'text-green-400 bg-green-600/20 border-green-500/30';
    if (cat.includes('hosting') || cat.includes('cdn')) return 'text-cyan-400 bg-cyan-600/20 border-cyan-500/30';
    if (cat.includes('advertising')) return 'text-orange-400 bg-orange-600/20 border-orange-500/30';
    if (cat.includes('ecommerce')) return 'text-emerald-400 bg-emerald-600/20 border-emerald-500/30';
    if (cat.includes('framework')) return 'text-indigo-400 bg-indigo-600/20 border-indigo-500/30';
    if (cat.includes('javascript') || cat.includes('library')) return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
    return 'text-gray-400 bg-gray-600/20 border-gray-500/30';
  };

  const domainData = result?.domainDetails?.[0];

  return (
    <div className="relative min-h-[500px] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-emerald-500/20">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-600/20 rounded-lg">
            <Cpu className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Tech Stack Analyzer</h3>
            <p className="text-xs text-gray-400 mt-0.5">Detect technologies used by any website</p>
          </div>
        </div>
        {result && (
          <button
            onClick={() => { setShowCustomForm(true); setResult(null); }}
            className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 rounded-lg text-emerald-300 text-sm font-medium transition-all flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            New Analysis
          </button>
        )}
      </div>

      {/* Input Form */}
      {showCustomForm && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Competitor Domain *
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  value={formData.competitorDomain}
                  onChange={(e) => setFormData({ ...formData, competitorDomain: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-emerald-500/50 focus:outline-none transition-colors"
                  placeholder="example.com"
                  required
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">Enter domain without http:// or https://</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Industry (Optional)
              </label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-emerald-500/50 focus:outline-none transition-colors"
                  placeholder="e.g., Digital Marketing, E-commerce..."
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !formData.competitorDomain}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Cpu className="w-5 h-5" />
              Analyze Tech Stack
            </button>
          </form>

          {error && (
            <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
        </motion.div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="relative mb-4">
              <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <Cpu className="w-6 h-6 text-emerald-400 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
            </div>
            <p className="text-emerald-400 font-medium">{statusMessage}</p>
            <p className="text-gray-500 text-sm mt-2">This may take 30-60 seconds</p>

            {/* Progress Indicators */}
            <div className="mt-6 grid grid-cols-3 gap-2 max-w-xs mx-auto">
              {['BuiltWith API', 'HTML Analysis', 'Data Processing'].map((step, i) => (
                <div key={step} className="text-center">
                  <div className={`w-full h-1 rounded-full mb-1 ${
                    statusMessage.toLowerCase().includes(step.toLowerCase().split(' ')[0].toLowerCase()) ||
                    (i === 0 && statusMessage.includes('domain')) ||
                    (i === 1 && statusMessage.includes('HTML')) ||
                    (i === 2 && statusMessage.includes('Compiling'))
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-gray-700'
                  }`} />
                  <span className="text-[10px] text-gray-500">{step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && result && domainData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2"
        >
          {/* Domain Info Header */}
          <div className="p-4 bg-gradient-to-r from-emerald-600/10 to-teal-600/10 border border-emerald-500/20 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                  {domainData.domain}
                  <a
                    href={`https://${domainData.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:text-emerald-300"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </h4>
                <p className="text-sm text-gray-400">{domainData.metadata?.title || 'No title detected'}</p>
              </div>
              <div className="flex items-center gap-2">
                {domainData.dataSources?.builtwith && (
                  <span className="px-2 py-1 bg-blue-600/20 text-blue-400 text-xs rounded-full">BuiltWith</span>
                )}
                {domainData.dataSources?.scraper && (
                  <span className="px-2 py-1 bg-purple-600/20 text-purple-400 text-xs rounded-full">HTML Analysis</span>
                )}
              </div>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 bg-gradient-to-br from-purple-600/10 to-purple-800/10 border border-purple-500/20 rounded-xl text-center">
              <div className="text-2xl font-bold text-purple-400">{domainData.summary?.totalTechnologies || 0}</div>
              <div className="text-xs text-purple-300">Technologies</div>
            </div>
            <div className="p-3 bg-gradient-to-br from-blue-600/10 to-blue-800/10 border border-blue-500/20 rounded-xl text-center">
              <div className="text-2xl font-bold text-blue-400">{domainData.summary?.analyticsCount || 0}</div>
              <div className="text-xs text-blue-300">Analytics</div>
            </div>
            <div className="p-3 bg-gradient-to-br from-orange-600/10 to-orange-800/10 border border-orange-500/20 rounded-xl text-center">
              <div className="text-2xl font-bold text-orange-400">{domainData.summary?.pluginsCount || 0}</div>
              <div className="text-xs text-orange-300">Plugins</div>
            </div>
            <div className="p-3 bg-gradient-to-br from-green-600/10 to-green-800/10 border border-green-500/20 rounded-xl text-center">
              <div className="text-2xl font-bold text-green-400">
                {domainData.summary?.hasErrors ? (
                  <AlertTriangle className="w-6 h-6 mx-auto text-yellow-400" />
                ) : (
                  <CheckCircle className="w-6 h-6 mx-auto" />
                )}
              </div>
              <div className="text-xs text-green-300">{domainData.summary?.hasErrors ? 'Has Issues' : 'Clean Scan'}</div>
            </div>
          </div>

          {/* CMS Info */}
          {domainData.cms && (
            <div className="p-4 bg-purple-600/10 border border-purple-500/20 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-600/20 rounded-lg">
                  <Code className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <div className="text-sm text-purple-300">Content Management System</div>
                  <div className="text-lg font-semibold text-white">{domainData.cms.name}</div>
                </div>
                <span className={`ml-auto px-2 py-1 text-xs rounded-full ${
                  domainData.cms.confidence === 'high' ? 'bg-green-600/20 text-green-400' :
                  'bg-yellow-600/20 text-yellow-400'
                }`}>
                  {domainData.cms.confidence} confidence
                </span>
              </div>
            </div>
          )}

          {/* WordPress Details */}
          {domainData.wordpressDetails?.detected && (
            <div className="p-4 bg-blue-600/10 border border-blue-500/20 rounded-xl">
              <button
                onClick={() => toggleSection('wordpress')}
                className="w-full flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-600/20 rounded-lg">
                    <Code className="w-5 h-5 text-blue-400" />
                  </div>
                  <div className="text-left">
                    <div className="text-sm text-blue-300">WordPress Details</div>
                    <div className="text-white font-medium">
                      Version {domainData.wordpressDetails.version || 'Unknown'} • Theme: {domainData.wordpressDetails.theme || 'Unknown'}
                    </div>
                  </div>
                </div>
                {expandedSections.wordpress ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </button>

              <AnimatePresence>
                {expandedSections.wordpress && domainData.wordpressDetails.plugins.length > 0 && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 pt-4 border-t border-blue-500/20"
                  >
                    <div className="text-sm text-blue-300 mb-2">Detected Plugins ({domainData.wordpressDetails.plugins.length})</div>
                    <div className="flex flex-wrap gap-2">
                      {domainData.wordpressDetails.plugins.map((plugin, i) => (
                        <span key={i} className="px-2 py-1 bg-blue-600/20 text-blue-300 text-xs rounded-full">
                          {plugin}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* All Technologies */}
          <div className="p-4 bg-gray-800/30 border border-gray-700/50 rounded-xl">
            <button
              onClick={() => toggleSection('technologies')}
              className="w-full flex items-center justify-between mb-3"
            >
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                All Detected Technologies ({domainData.technologies?.length || 0})
              </h4>
              {expandedSections.technologies ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </button>

            <AnimatePresence>
              {expandedSections.technologies && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-2"
                >
                  {domainData.technologies?.slice(0, 20).map((tech, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.02 }}
                      className={`flex items-center justify-between p-3 rounded-lg border ${getCategoryColor(tech.category)}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-black/20 rounded">
                          {getCategoryIcon(tech.category)}
                        </div>
                        <div>
                          <span className="text-sm text-white font-medium">{tech.name}</span>
                          {tech.version && (
                            <span className="text-xs text-gray-400 ml-2">v{tech.version}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs opacity-70">{tech.category}</span>
                        <span className={`px-1.5 py-0.5 text-[10px] rounded ${
                          tech.confidence === 'high' ? 'bg-green-600/30 text-green-400' :
                          tech.confidence === 'medium' ? 'bg-yellow-600/30 text-yellow-400' :
                          'bg-gray-600/30 text-gray-400'
                        }`}>
                          {tech.confidence}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                  {(domainData.technologies?.length || 0) > 20 && (
                    <div className="text-center text-gray-500 text-sm py-2">
                      +{(domainData.technologies?.length || 0) - 20} more technologies detected
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Category Breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {domainData.analytics?.length > 0 && (
              <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-4 h-4 text-blue-400" />
                  <span className="text-xs text-blue-300 font-medium">Analytics</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {domainData.analytics.slice(0, 3).map((a, i) => (
                    <span key={i} className="px-2 py-0.5 bg-blue-600/20 text-blue-300 text-xs rounded">{a.name}</span>
                  ))}
                </div>
              </div>
            )}

            {domainData.adNetworks?.length > 0 && (
              <div className="p-3 bg-orange-600/10 border border-orange-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Megaphone className="w-4 h-4 text-orange-400" />
                  <span className="text-xs text-orange-300 font-medium">Ad Networks</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {domainData.adNetworks.slice(0, 3).map((a, i) => (
                    <span key={i} className="px-2 py-0.5 bg-orange-600/20 text-orange-300 text-xs rounded">{a.name}</span>
                  ))}
                </div>
              </div>
            )}

            {domainData.frameworks?.length > 0 && (
              <div className="p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Code className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs text-indigo-300 font-medium">Frameworks</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {domainData.frameworks.slice(0, 3).map((f, i) => (
                    <span key={i} className="px-2 py-0.5 bg-indigo-600/20 text-indigo-300 text-xs rounded">{f.name}</span>
                  ))}
                </div>
              </div>
            )}

            {domainData.hosting?.length > 0 && (
              <div className="p-3 bg-cyan-600/10 border border-cyan-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Server className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs text-cyan-300 font-medium">Hosting/CDN</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {domainData.hosting.slice(0, 3).map((h, i) => (
                    <span key={i} className="px-2 py-0.5 bg-cyan-600/20 text-cyan-300 text-xs rounded">{h.name}</span>
                  ))}
                </div>
              </div>
            )}

            {domainData.ecommerce?.length > 0 && (
              <div className="p-3 bg-emerald-600/10 border border-emerald-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs text-emerald-300 font-medium">E-commerce</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {domainData.ecommerce.slice(0, 3).map((e, i) => (
                    <span key={i} className="px-2 py-0.5 bg-emerald-600/20 text-emerald-300 text-xs rounded">{e.name}</span>
                  ))}
                </div>
              </div>
            )}

            {domainData.security?.length > 0 && (
              <div className="p-3 bg-green-600/10 border border-green-500/20 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-4 h-4 text-green-400" />
                  <span className="text-xs text-green-300 font-medium">Security</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {domainData.security.slice(0, 3).map((s, i) => (
                    <span key={i} className="px-2 py-0.5 bg-green-600/20 text-green-300 text-xs rounded">{s.name}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Metadata Section */}
          {domainData.metadata && (
            <div className="p-4 bg-gray-800/30 border border-gray-700/50 rounded-xl">
              <button
                onClick={() => toggleSection('metadata')}
                className="w-full flex items-center justify-between"
              >
                <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-gray-400" />
                  Page Metadata
                </h4>
                {expandedSections.metadata ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </button>

              <AnimatePresence>
                {expandedSections.metadata && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 space-y-3"
                  >
                    {domainData.metadata.title && (
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Title</div>
                        <div className="text-sm text-white">{domainData.metadata.title}</div>
                      </div>
                    )}
                    {domainData.metadata.description && (
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Description</div>
                        <div className="text-sm text-gray-300">{domainData.metadata.description}</div>
                      </div>
                    )}
                    {domainData.metadata.generator && (
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Generator</div>
                        <div className="text-sm text-gray-300">{domainData.metadata.generator}</div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Analysis Info */}
          <div className="text-xs text-gray-500 text-center pt-2 border-t border-gray-800">
            Analyzed at {new Date(domainData.timestamp).toLocaleString()} •
            Data sources: {domainData.dataSources?.builtwith ? 'BuiltWith' : ''}{domainData.dataSources?.builtwith && domainData.dataSources?.scraper ? ', ' : ''}{domainData.dataSources?.scraper ? 'HTML Analysis' : ''}
          </div>
        </motion.div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(15, 15, 35, 0.4); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: linear-gradient(135deg, #10b981, #14b8a6); border-radius: 3px; }
      `}</style>
    </div>
  );
};

export default TechStackAnalyzerWidget;
