import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Link2,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Save,
  FolderOpen,
  Plus,
  ChevronDown,
  ExternalLink,
  AlertCircle,
  Sparkles,
  History,
  X
} from 'lucide-react';

interface UTMParams {
  url: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
}

interface UTMTemplate {
  id: string;
  name: string;
  params: Partial<UTMParams>;
  platform: string;
}

interface SavedUTM {
  id: string;
  name: string;
  params: UTMParams;
  generatedUrl: string;
  createdAt: string;
}

const UTMBuilder: React.FC = () => {
  const [params, setParams] = useState<UTMParams>({
    url: '',
    source: '',
    medium: '',
    campaign: '',
    term: '',
    content: ''
  });

  const [generatedUrl, setGeneratedUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [savedUTMs, setSavedUTMs] = useState<SavedUTM[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Predefined templates for common platforms
  const templates: UTMTemplate[] = [
    {
      id: 'google_search',
      name: 'Google Search Ads',
      platform: 'google',
      params: { source: 'google', medium: 'cpc', campaign: '{campaign_name}' }
    },
    {
      id: 'google_display',
      name: 'Google Display Ads',
      platform: 'google',
      params: { source: 'google', medium: 'display', campaign: '{campaign_name}' }
    },
    {
      id: 'facebook_ads',
      name: 'Facebook Ads',
      platform: 'facebook',
      params: { source: 'facebook', medium: 'paid_social', campaign: '{{campaign.name}}' }
    },
    {
      id: 'instagram_ads',
      name: 'Instagram Ads',
      platform: 'instagram',
      params: { source: 'instagram', medium: 'paid_social', campaign: '{{campaign.name}}' }
    },
    {
      id: 'linkedin_ads',
      name: 'LinkedIn Ads',
      platform: 'linkedin',
      params: { source: 'linkedin', medium: 'paid_social', campaign: '{campaign_name}' }
    },
    {
      id: 'email_campaign',
      name: 'Email Campaign',
      platform: 'email',
      params: { source: 'newsletter', medium: 'email', campaign: '' }
    },
    {
      id: 'twitter_ads',
      name: 'Twitter/X Ads',
      platform: 'twitter',
      params: { source: 'twitter', medium: 'paid_social', campaign: '' }
    }
  ];

  // Load saved UTMs from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('iverton_saved_utms');
    if (saved) {
      try {
        setSavedUTMs(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load saved UTMs');
      }
    }
  }, []);

  // Generate URL whenever params change
  useEffect(() => {
    generateUrl();
  }, [params]);

  const validateUrl = (url: string): boolean => {
    if (!url) {
      setUrlError('');
      return false;
    }

    try {
      // Add protocol if missing
      let testUrl = url;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        testUrl = 'https://' + url;
      }
      new URL(testUrl);
      setUrlError('');
      return true;
    } catch {
      setUrlError('Please enter a valid URL');
      return false;
    }
  };

  const generateUrl = () => {
    if (!params.url) {
      setGeneratedUrl('');
      return;
    }

    if (!validateUrl(params.url)) {
      setGeneratedUrl('');
      return;
    }

    let baseUrl = params.url;
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = 'https://' + baseUrl;
    }

    const utmParams: string[] = [];

    if (params.source) utmParams.push(`utm_source=${encodeURIComponent(params.source)}`);
    if (params.medium) utmParams.push(`utm_medium=${encodeURIComponent(params.medium)}`);
    if (params.campaign) utmParams.push(`utm_campaign=${encodeURIComponent(params.campaign)}`);
    if (params.term) utmParams.push(`utm_term=${encodeURIComponent(params.term)}`);
    if (params.content) utmParams.push(`utm_content=${encodeURIComponent(params.content)}`);

    if (utmParams.length === 0) {
      setGeneratedUrl(baseUrl);
      return;
    }

    const separator = baseUrl.includes('?') ? '&' : '?';
    setGeneratedUrl(`${baseUrl}${separator}${utmParams.join('&')}`);
  };

  const copyToClipboard = async () => {
    if (!generatedUrl) return;

    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const applyTemplate = (template: UTMTemplate) => {
    setParams(prev => ({
      ...prev,
      ...template.params
    }));
    setShowTemplates(false);
  };

  const clearAll = () => {
    setParams({
      url: '',
      source: '',
      medium: '',
      campaign: '',
      term: '',
      content: ''
    });
    setGeneratedUrl('');
  };

  const saveUTM = () => {
    if (!saveName.trim() || !generatedUrl) return;

    const newSaved: SavedUTM = {
      id: Date.now().toString(),
      name: saveName,
      params: { ...params },
      generatedUrl,
      createdAt: new Date().toISOString()
    };

    const updated = [newSaved, ...savedUTMs].slice(0, 20); // Keep last 20
    setSavedUTMs(updated);
    localStorage.setItem('iverton_saved_utms', JSON.stringify(updated));

    setShowSaveModal(false);
    setSaveName('');
  };

  const loadSavedUTM = (saved: SavedUTM) => {
    setParams(saved.params);
    setShowHistory(false);
  };

  const deleteSavedUTM = (id: string) => {
    const updated = savedUTMs.filter(s => s.id !== id);
    setSavedUTMs(updated);
    localStorage.setItem('iverton_saved_utms', JSON.stringify(updated));
  };

  const getPlatformColor = (platform: string) => {
    const colors: Record<string, string> = {
      google: 'bg-blue-500',
      facebook: 'bg-blue-600',
      instagram: 'bg-pink-500',
      linkedin: 'bg-blue-700',
      email: 'bg-green-500',
      twitter: 'bg-sky-500'
    };
    return colors[platform] || 'bg-purple-500';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Link2 className="w-7 h-7 text-purple-400" />
            UTM Builder
          </h2>
          <p className="text-gray-400 mt-1">
            Create trackable campaign URLs with UTM parameters
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistory(true)}
            className="px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2"
          >
            <History className="w-4 h-4" />
            History
          </button>
          <button
            onClick={clearAll}
            className="px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="space-y-4">
          {/* Templates */}
          <div className="glass-effect rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-300">Quick Templates</label>
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="text-purple-400 hover:text-purple-300 text-sm flex items-center gap-1"
              >
                <FolderOpen className="w-4 h-4" />
                {showTemplates ? 'Hide' : 'Show All'}
              </button>
            </div>

            <div className={`grid grid-cols-2 gap-2 ${showTemplates ? '' : 'max-h-24 overflow-hidden'}`}>
              {templates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => applyTemplate(template)}
                  className="p-2 bg-gray-700/50 hover:bg-gray-700 rounded-lg text-left transition-colors group"
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getPlatformColor(template.platform)}`} />
                    <span className="text-sm text-white group-hover:text-purple-400 transition-colors">
                      {template.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* URL Input */}
          <div className="glass-effect rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Website URL <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={params.url}
              onChange={(e) => setParams(prev => ({ ...prev, url: e.target.value }))}
              placeholder="https://example.com/landing-page"
              className={`w-full px-4 py-3 bg-gray-700 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                urlError ? 'border-red-500' : 'border-gray-600'
              }`}
            />
            {urlError && (
              <p className="mt-1 text-sm text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {urlError}
              </p>
            )}
          </div>

          {/* UTM Parameters */}
          <div className="glass-effect rounded-xl p-4 space-y-4">
            <h3 className="text-sm font-medium text-gray-300 mb-2">UTM Parameters</h3>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Campaign Source (utm_source) <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={params.source}
                onChange={(e) => setParams(prev => ({ ...prev, source: e.target.value }))}
                placeholder="google, facebook, newsletter"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="mt-1 text-xs text-gray-500">Identifies which site sent the traffic</p>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Campaign Medium (utm_medium) <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={params.medium}
                onChange={(e) => setParams(prev => ({ ...prev, medium: e.target.value }))}
                placeholder="cpc, email, social, banner"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="mt-1 text-xs text-gray-500">Identifies the marketing medium</p>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Campaign Name (utm_campaign) <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={params.campaign}
                onChange={(e) => setParams(prev => ({ ...prev, campaign: e.target.value }))}
                placeholder="summer_sale, product_launch"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="mt-1 text-xs text-gray-500">Identifies the specific campaign</p>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Campaign Term (utm_term)
              </label>
              <input
                type="text"
                value={params.term}
                onChange={(e) => setParams(prev => ({ ...prev, term: e.target.value }))}
                placeholder="running+shoes, marketing+software"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="mt-1 text-xs text-gray-500">Identifies paid search keywords</p>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Campaign Content (utm_content)
              </label>
              <input
                type="text"
                value={params.content}
                onChange={(e) => setParams(prev => ({ ...prev, content: e.target.value }))}
                placeholder="logolink, textlink, banner_v1"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="mt-1 text-xs text-gray-500">Differentiates ads or links pointing to the same URL</p>
            </div>
          </div>
        </div>

        {/* Output Section */}
        <div className="space-y-4">
          {/* Generated URL */}
          <div className="glass-effect rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-300">Generated URL</label>
              <div className="flex items-center gap-2">
                {generatedUrl && (
                  <>
                    <button
                      onClick={() => setShowSaveModal(true)}
                      className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                      title="Save URL"
                    >
                      <Save className="w-4 h-4" />
                    </button>
                    <a
                      href={generatedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                      title="Test URL"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </>
                )}
              </div>
            </div>

            <div className="relative">
              <textarea
                readOnly
                value={generatedUrl}
                placeholder="Your generated URL will appear here..."
                className="w-full h-32 px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-green-400 font-mono text-sm resize-none focus:outline-none"
              />

              {generatedUrl && (
                <button
                  onClick={copyToClipboard}
                  className={`absolute bottom-3 right-3 px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
                    copied
                      ? 'bg-green-500 text-white'
                      : 'bg-purple-500 hover:bg-purple-600 text-white'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy URL
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* URL Breakdown */}
          {generatedUrl && (
            <div className="glass-effect rounded-xl p-4">
              <label className="block text-sm font-medium text-gray-300 mb-3">URL Breakdown</label>
              <div className="space-y-2">
                {params.url && (
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-gray-500 min-w-[100px]">Base URL:</span>
                    <span className="text-white break-all">{params.url}</span>
                  </div>
                )}
                {params.source && (
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-gray-500 min-w-[100px]">utm_source:</span>
                    <span className="text-blue-400">{params.source}</span>
                  </div>
                )}
                {params.medium && (
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-gray-500 min-w-[100px]">utm_medium:</span>
                    <span className="text-green-400">{params.medium}</span>
                  </div>
                )}
                {params.campaign && (
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-gray-500 min-w-[100px]">utm_campaign:</span>
                    <span className="text-yellow-400">{params.campaign}</span>
                  </div>
                )}
                {params.term && (
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-gray-500 min-w-[100px]">utm_term:</span>
                    <span className="text-orange-400">{params.term}</span>
                  </div>
                )}
                {params.content && (
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-gray-500 min-w-[100px]">utm_content:</span>
                    <span className="text-pink-400">{params.content}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tips */}
          <div className="glass-effect rounded-xl p-4 border border-purple-500/20">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-purple-400 mt-0.5" />
              <div>
                <h4 className="font-medium text-white mb-2">UTM Best Practices</h4>
                <ul className="text-sm text-gray-400 space-y-1">
                  <li>• Use lowercase for consistency in analytics</li>
                  <li>• Avoid spaces - use underscores or hyphens</li>
                  <li>• Be consistent with naming conventions</li>
                  <li>• Keep campaign names descriptive but short</li>
                  <li>• Document your UTM strategy for the team</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save Modal */}
      <AnimatePresence>
        {showSaveModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={() => setShowSaveModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-md mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-semibold text-white mb-4">Save UTM Link</h3>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Link Name
                </label>
                <input
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="e.g., Summer Sale - Facebook"
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveUTM}
                  disabled={!saveName.trim()}
                  className="flex-1 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={() => setShowHistory(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white">Saved UTM Links</h3>
                <button
                  onClick={() => setShowHistory(false)}
                  className="p-1 text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {savedUTMs.length === 0 ? (
                <div className="text-center py-12">
                  <History className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400">No saved UTM links yet</p>
                  <p className="text-sm text-gray-500 mt-1">Save your generated URLs for quick access</p>
                </div>
              ) : (
                <div className="space-y-3 overflow-y-auto flex-1">
                  {savedUTMs.map((saved) => (
                    <div
                      key={saved.id}
                      className="p-4 bg-gray-700/50 rounded-lg group"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-medium text-white">{saved.name}</h4>
                          <p className="text-xs text-gray-500">
                            {new Date(saved.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => loadSavedUTM(saved)}
                            className="p-1.5 text-purple-400 hover:bg-purple-500/20 rounded"
                            title="Load"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(saved.generatedUrl);
                            }}
                            className="p-1.5 text-green-400 hover:bg-green-500/20 rounded"
                            title="Copy"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteSavedUTM(saved.id)}
                            className="p-1.5 text-red-400 hover:bg-red-500/20 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-green-400 font-mono break-all">
                        {saved.generatedUrl}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UTMBuilder;
