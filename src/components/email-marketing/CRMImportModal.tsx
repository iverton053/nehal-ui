import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Users,
  Search,
  Check,
  Database,
  ArrowRight,
  Loader2,
  UserPlus,
  Building2,
  Mail,
  Tag,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { emailMarketingService } from '../../services/emailMarketingService';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { useEmailMarketingStore } from '../../stores/emailMarketingStore';
import { List } from 'lucide-react';

interface CRMContact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  company?: string;
  jobTitle?: string;
  phone?: string;
  tags: string[];
  leadScore: number;
  lifecycleStage: string;
  createdAt: string;
}

interface CRMImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (imported: number) => void;
  selectedListIds?: string[];
  showListSelector?: boolean;
}

const CRMImportModal: React.FC<CRMImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
  selectedListIds: externalListIds,
  showListSelector = false
}) => {
  const { selectedClientId } = useComprehensiveClientStore();
  const clientId = selectedClientId || undefined;
  const { lists, fetchLists } = useEmailMarketingStore();

  const [contacts, setContacts] = useState<CRMContact[]>([]);
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
  const [internalSelectedLists, setInternalSelectedLists] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({ totalCrmContacts: 0, alreadyImported: 0, availableToImport: 0 });
  const [importResult, setImportResult] = useState<{ imported: number; updated: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Determine which list IDs to use
  const shouldShowListSelector = showListSelector || !externalListIds || externalListIds.length === 0;
  const selectedListIds = shouldShowListSelector ? Array.from(internalSelectedLists) : (externalListIds || []);

  // Fetch lists when showing list selector
  useEffect(() => {
    if (isOpen && shouldShowListSelector) {
      fetchLists();
    }
  }, [isOpen, shouldShowListSelector, fetchLists]);

  const toggleListSelection = (listId: string) => {
    setInternalSelectedLists(prev => {
      const newSet = new Set(prev);
      if (newSet.has(listId)) {
        newSet.delete(listId);
      } else {
        newSet.add(listId);
      }
      return newSet;
    });
  };

  // Fetch CRM contacts
  const fetchContacts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await emailMarketingService.getCrmContacts({
        clientId,
        search: searchQuery,
        page,
        limit: 20,
        excludeExisting: true
      });

      if (response.success && response.data) {
        setContacts(response.data.contacts);
        setTotalPages(response.data.pagination.pages);
        setStats(response.data.stats);
      } else {
        setError(response.error || 'Failed to load contacts');
      }
    } catch (err) {
      setError('Failed to load CRM contacts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchContacts();
    }
  }, [isOpen, page, clientId]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isOpen) {
        setPage(1);
        fetchContacts();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const toggleContact = (contactId: string) => {
    setSelectedContacts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(contactId)) {
        newSet.delete(contactId);
      } else {
        newSet.add(contactId);
      }
      return newSet;
    });
  };

  const toggleAll = () => {
    if (selectedContacts.size === contacts.length) {
      setSelectedContacts(new Set());
    } else {
      setSelectedContacts(new Set(contacts.map(c => c.id)));
    }
  };

  const handleImport = async () => {
    if (selectedContacts.size === 0) return;

    setImporting(true);
    setError(null);
    try {
      const response = await emailMarketingService.importCrmContacts({
        contactIds: Array.from(selectedContacts),
        listIds: selectedListIds,
        clientId,
        tags: ['crm-import'],
        syncEnabled: true
      });

      if (response.success && response.data) {
        setImportResult(response.data);
        onImportComplete(response.data.imported + response.data.updated);

        // Refresh contacts list
        setTimeout(() => {
          fetchContacts();
          setSelectedContacts(new Set());
        }, 1500);
      } else {
        setError(response.error || 'Import failed');
      }
    } catch (err) {
      setError('Failed to import contacts');
    } finally {
      setImporting(false);
    }
  };

  const getLifecycleColor = (stage: string) => {
    const colors: Record<string, string> = {
      subscriber: 'bg-gray-500',
      lead: 'bg-blue-500',
      marketing_qualified_lead: 'bg-purple-500',
      sales_qualified_lead: 'bg-indigo-500',
      opportunity: 'bg-yellow-500',
      customer: 'bg-green-500',
      evangelist: 'bg-pink-500'
    };
    return colors[stage] || 'bg-gray-500';
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        style={{ zIndex: 1000000 }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-gray-900 rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col border border-gray-700"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex-shrink-0 flex items-center justify-between p-5 border-b border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-600/20 rounded-lg">
                <Database className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Import from CRM</h2>
                <p className="text-sm text-gray-400">Select contacts to add to your email lists</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-800/50 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Stats Bar */}
          <div className="flex-shrink-0 px-5 py-3 bg-gray-800/50 border-b border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6 text-sm">
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-400">Total in CRM:</span>
                  <span className="text-white font-medium">{stats.totalCrmContacts}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="text-gray-400">Already imported:</span>
                  <span className="text-green-400 font-medium">{stats.alreadyImported}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <UserPlus className="w-4 h-4 text-blue-400" />
                  <span className="text-gray-400">Available:</span>
                  <span className="text-blue-400 font-medium">{stats.availableToImport}</span>
                </div>
              </div>
              <button
                onClick={fetchContacts}
                disabled={loading}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* List Selector - shown when no external lists provided */}
          {shouldShowListSelector && (
            <div className="flex-shrink-0 px-5 py-3 bg-indigo-900/20 border-b border-gray-700">
              <div className="flex items-center gap-2 mb-2">
                <List className="w-4 h-4 text-indigo-400" />
                <span className="text-sm font-medium text-white">Select target lists:</span>
                {selectedListIds.length > 0 && (
                  <span className="text-xs text-indigo-400">({selectedListIds.length} selected)</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {lists.length === 0 ? (
                  <span className="text-sm text-gray-400">No lists available. Create a list first.</span>
                ) : (
                  lists.map(list => (
                    <button
                      key={list.id}
                      onClick={() => toggleListSelection(list.id)}
                      className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                        internalSelectedLists.has(list.id)
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-500'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        {internalSelectedLists.has(list.id) && <Check className="w-3 h-3" />}
                        {list.name}
                        <span className="text-xs opacity-60">({list.subscriberCount || 0})</span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Search */}
          <div className="flex-shrink-0 p-4 border-b border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contacts by name, email, or company..."
                className="w-full pl-10 pr-4 py-2.5 bg-gray-800 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
          </div>

          {/* Import Result Banner */}
          {importResult && (
            <div className="flex-shrink-0 mx-5 mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <span className="text-green-400 font-medium">
                  Import complete: {importResult.imported} imported, {importResult.updated} updated, {importResult.skipped} skipped
                </span>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="flex-shrink-0 mx-5 mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-red-400" />
                <span className="text-red-400">{error}</span>
              </div>
            </div>
          )}

          {/* Contact List */}
          <div className="flex-1 overflow-y-auto p-5">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-purple-400 animate-spin mb-4" />
                <p className="text-gray-400">Loading CRM contacts...</p>
              </div>
            ) : contacts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users className="w-12 h-12 text-gray-600 mb-4" />
                <h3 className="text-lg font-medium text-white mb-2">No contacts available</h3>
                <p className="text-gray-400 max-w-md">
                  {searchQuery
                    ? 'No contacts match your search. Try a different query.'
                    : 'All CRM contacts with email opt-in have already been imported, or no contacts exist in your CRM yet.'}
                </p>
              </div>
            ) : (
              <>
                {/* Select All */}
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={toggleAll}
                    className="flex items-center space-x-2 text-sm text-purple-400 hover:text-purple-300"
                  >
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                      selectedContacts.size === contacts.length
                        ? 'bg-purple-600 border-purple-600'
                        : 'border-gray-600 hover:border-gray-500'
                    }`}>
                      {selectedContacts.size === contacts.length && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <span>Select all ({contacts.length})</span>
                  </button>
                  <span className="text-sm text-gray-400">
                    {selectedContacts.size} selected
                  </span>
                </div>

                {/* Contact Cards */}
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <div
                      key={contact.id}
                      onClick={() => toggleContact(contact.id)}
                      className={`p-4 rounded-lg border cursor-pointer transition-all ${
                        selectedContacts.has(contact.id)
                          ? 'bg-purple-600/10 border-purple-500/50'
                          : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
                      }`}
                    >
                      <div className="flex items-start space-x-4">
                        {/* Checkbox */}
                        <div className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center mt-1 transition-colors ${
                          selectedContacts.has(contact.id)
                            ? 'bg-purple-600 border-purple-600'
                            : 'border-gray-600'
                        }`}>
                          {selectedContacts.has(contact.id) && <Check className="w-3 h-3 text-white" />}
                        </div>

                        {/* Contact Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-medium text-white truncate">{contact.fullName}</h4>
                            <span className={`px-2 py-0.5 text-xs rounded-full text-white ${getLifecycleColor(contact.lifecycleStage)}`}>
                              {contact.lifecycleStage.replace(/_/g, ' ')}
                            </span>
                          </div>

                          <div className="flex items-center space-x-4 text-sm text-gray-400">
                            <div className="flex items-center space-x-1">
                              <Mail className="w-3.5 h-3.5" />
                              <span className="truncate">{contact.email}</span>
                            </div>
                            {contact.company && (
                              <div className="flex items-center space-x-1">
                                <Building2 className="w-3.5 h-3.5" />
                                <span className="truncate">{contact.company}</span>
                              </div>
                            )}
                          </div>

                          {/* Tags and Score */}
                          <div className="flex items-center space-x-3 mt-2">
                            <div className="flex items-center space-x-1">
                              <TrendingUp className="w-3.5 h-3.5 text-green-400" />
                              <span className="text-xs text-gray-400">Score: {contact.leadScore}</span>
                            </div>
                            {contact.tags.length > 0 && (
                              <div className="flex items-center space-x-1">
                                <Tag className="w-3.5 h-3.5 text-blue-400" />
                                <span className="text-xs text-gray-400">{contact.tags.slice(0, 2).join(', ')}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center space-x-2 mt-6">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-400">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex-shrink-0 flex items-center justify-between p-4 bg-gray-800/50 border-t border-gray-700">
            <p className="text-sm text-gray-400">
              {selectedListIds.length > 0
                ? `Contacts will be added to ${selectedListIds.length} selected list(s)`
                : 'Please select at least one list first'}
            </p>
            <div className="flex items-center space-x-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={selectedContacts.size === 0 || selectedListIds.length === 0 || importing}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Import {selectedContacts.size} Contact{selectedContacts.size !== 1 ? 's' : ''}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default CRMImportModal;
