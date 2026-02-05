import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  ChevronDown,
  Check,
  Sparkles,
  Target,
  Ban,
  Users,
  Search,
  AlertCircle,
} from 'lucide-react';
import { useComprehensiveClientStore } from '../../../../stores/comprehensiveClientStore';
import { useBrandAssetsForContent } from '../../../../hooks/useBrandAssetsForContent';

interface ClientSelectionStepProps {
  selectedClientId: string | null;
  onClientSelect: (clientId: string | null) => void;
  generatorType: string;
}

const ClientSelectionStep: React.FC<ClientSelectionStepProps> = ({
  selectedClientId,
  onClientSelect,
  generatorType: _generatorType, // eslint-disable-line
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { clients, loadClients, isLoading } = useComprehensiveClientStore();
  const {
    guidelines,
    hasBrandAssets: _hasBrandAssets, // eslint-disable-line
    selectedClientName,
  } = useBrandAssetsForContent();

  // Load clients on mount
  useEffect(() => {
    if (clients.length === 0) {
      loadClients();
    }
  }, [clients.length, loadClients]);

  // Filter clients based on search
  const filteredClients = clients.filter(
    (client) =>
      client.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.company?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedClient = clients.find((c) => c.id === selectedClientId);

  // Extract brand context for display
  const brandContext = {
    brandVoice: guidelines?.description || null,
    doNotUse: guidelines?.doNotUse || [],
    targetKeywords: selectedClient?.business?.targetKeywords || selectedClient?.business?.target_keywords || [],
    targetAudience: selectedClient?.business?.targetAudience || selectedClient?.business?.target_audience || null,
    industry: selectedClient?.industry || null,
  };

  const hasAnyContext =
    brandContext.brandVoice ||
    brandContext.doNotUse.length > 0 ||
    brandContext.targetKeywords.length > 0 ||
    brandContext.targetAudience ||
    brandContext.industry;

  return (
    <div className="space-y-6">
      {/* Client Selection */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Select Client</h3>
            <p className="text-sm text-gray-400">
              Choose a client to apply their brand guidelines
            </p>
          </div>
        </div>

        {/* Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="w-full flex items-center justify-between px-4 py-3 bg-white/5 border border-white/10 rounded-xl hover:border-white/20 transition-all"
          >
            <div className="flex items-center gap-3">
              {selectedClient ? (
                <>
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white font-medium">
                      {selectedClient.name || selectedClient.company}
                    </p>
                    <p className="text-xs text-gray-500">
                      {selectedClient.industry || 'No industry set'}
                    </p>
                  </div>
                </>
              ) : (
                <span className="text-gray-400">Select a client (optional)</span>
              )}
            </div>
            <ChevronDown
              className={`w-5 h-5 text-gray-400 transition-transform ${
                isDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute z-50 w-full mt-2 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl overflow-hidden"
            >
              {/* Search */}
              <div className="p-3 border-b border-white/10">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    placeholder="Search clients..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Options */}
              <div className="max-h-60 overflow-y-auto">
                {/* Skip option */}
                <button
                  onClick={() => {
                    onClientSelect(null);
                    setIsDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left"
                >
                  <div className="w-8 h-8 rounded-lg bg-gray-500/20 flex items-center justify-center">
                    <Users className="w-4 h-4 text-gray-400" />
                  </div>
                  <div>
                    <p className="text-gray-300 font-medium">Skip - No client</p>
                    <p className="text-xs text-gray-500">Generate without brand guidelines</p>
                  </div>
                  {!selectedClientId && (
                    <Check className="w-4 h-4 text-purple-400 ml-auto" />
                  )}
                </button>

                {/* Client options */}
                {isLoading ? (
                  <div className="px-4 py-6 text-center">
                    <div className="w-6 h-6 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto" />
                    <p className="text-sm text-gray-500 mt-2">Loading clients...</p>
                  </div>
                ) : filteredClients.length === 0 ? (
                  <div className="px-4 py-6 text-center">
                    <p className="text-sm text-gray-500">No clients found</p>
                  </div>
                ) : (
                  filteredClients.map((client) => (
                    <button
                      key={client.id}
                      onClick={() => {
                        onClientSelect(client.id);
                        setIsDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">
                          {client.name || client.company}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {client.industry || 'No industry'}
                        </p>
                      </div>
                      {selectedClientId === client.id && (
                        <Check className="w-4 h-4 text-purple-400 flex-shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Brand Context Preview */}
      {selectedClientId && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-2xl p-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">
                We'll Automatically Apply
              </h3>
              <p className="text-sm text-gray-400">
                Brand intelligence for {selectedClientName || 'this client'}
              </p>
            </div>
          </div>

          {hasAnyContext ? (
            <div className="space-y-3">
              {/* Brand Voice */}
              {brandContext.brandVoice && (
                <div className="flex items-start gap-3 p-3 bg-white/5 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Brand Voice</p>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">
                      {brandContext.brandVoice}
                    </p>
                  </div>
                </div>
              )}

              {/* Industry */}
              {brandContext.industry && (
                <div className="flex items-start gap-3 p-3 bg-white/5 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Industry Context</p>
                    <p className="text-xs text-gray-400 mt-0.5">{brandContext.industry}</p>
                  </div>
                </div>
              )}

              {/* Target Audience */}
              {brandContext.targetAudience && (
                <div className="flex items-start gap-3 p-3 bg-white/5 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
                    <Users className="w-4 h-4 text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Target Audience</p>
                    <p className="text-xs text-gray-400 mt-0.5">{brandContext.targetAudience}</p>
                  </div>
                </div>
              )}

              {/* Target Keywords */}
              {brandContext.targetKeywords.length > 0 && (
                <div className="flex items-start gap-3 p-3 bg-white/5 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                    <Target className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Target Keywords</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {brandContext.targetKeywords.slice(0, 5).map((keyword, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-full text-xs text-amber-300"
                        >
                          {keyword}
                        </span>
                      ))}
                      {brandContext.targetKeywords.length > 5 && (
                        <span className="text-xs text-gray-500">
                          +{brandContext.targetKeywords.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Do Not Use */}
              {brandContext.doNotUse.length > 0 && (
                <div className="flex items-start gap-3 p-3 bg-white/5 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center flex-shrink-0">
                    <Ban className="w-4 h-4 text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Will Avoid</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {brandContext.doNotUse.length} restricted phrase{brandContext.doNotUse.length > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-3 p-4 bg-white/5 rounded-xl">
              <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-white">No Brand Guidelines Found</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Add brand guidelines in the Brand Assets section to enhance AI generation quality.
                </p>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* No Client Selected Info */}
      {!selectedClientId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center"
        >
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-gray-500" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No Client Selected</h3>
          <p className="text-sm text-gray-400 max-w-md mx-auto">
            You can generate content without selecting a client, but selecting one allows us to apply brand guidelines and optimize for their audience.
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default ClientSelectionStep;
