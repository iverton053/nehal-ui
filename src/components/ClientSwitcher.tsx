import React, { useState, useEffect, useRef, memo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Building, Globe, CheckCircle, Pause, AlertCircle, Users, X, DollarSign, TrendingUp, MoreVertical, Edit, Archive, Trash2, Download, Upload, Search, Filter, Clock, Star, Plus, Mail, Phone, Loader2, UserPlus } from 'lucide-react';
import { useAgencyStore } from '../stores/agencyStore';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import type { Client } from '../types/agency';
import type { ComprehensiveClient } from '../types/comprehensiveClient';

// Type for clients that can be either Client or ComprehensiveClient
type AnyClient = Client | ComprehensiveClient;

// Helper to get company name from either client type
const getClientCompany = (client: AnyClient): string => {
  if ('company' in client && client.company) {
    return client.company;
  }
  return client.name;
};

interface ClientSwitcherProps {
  isCollapsed?: boolean;
  compact?: boolean;
  onClose?: () => void;
}

// Initial form state for new client
const initialFormState = {
  name: '',
  company: '',
  email: '',
  phone: '',
  website: '',
  industry: '',
};

const ClientSwitcher: React.FC<ClientSwitcherProps> = ({ isCollapsed = false, compact = false, onClose }) => {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(compact ? false : false); // Start closed in compact mode
  const [showAddClientForm, setShowAddClientForm] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState<string | null>(null);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'prospect' | 'onboarding'>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Add client form state
  const [formData, setFormData] = useState(initialFormState);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    availableClients,
    selectedClientId,
    setSelectedClient,
    clients,
    loadClients,
    isLoading
  } = useAgencyStore();

  const {
    clients: comprehensiveClients,
    selectedClient: comprehensiveSelectedClient,
    switchToClient,
    startEditingClient,
    archiveClient,
    deleteClient,
    exportClientData,
    exportAllClients,
    importClientData,
    getRecentClients,
    addClient,
    loadClients: loadComprehensiveClients,
    isLoading: comprehensiveLoading,
    error: comprehensiveError,
    clearError
  } = useComprehensiveClientStore();

  // Track if we've triggered the initial load
  const hasLoadedRef = useRef(false);

  // Load clients on component mount only once
  useEffect(() => {
    // Only load once on mount to prevent infinite loops
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    // Load from comprehensive store (main client database)
    if (comprehensiveClients.length === 0) {
      loadComprehensiveClients();
    }
    // Also load from agency store as fallback
    if (clients.length === 0) {
      loadClients();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowModal(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close modal on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowModal(false);
      }
    };

    if (showModal) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [showModal]);

  const selectedClient = comprehensiveSelectedClient || clients.find(client => client.id === selectedClientId);
  
  // Apply search and filters
  const baseClients: AnyClient[] = comprehensiveClients.length > 0 ? comprehensiveClients : (availableClients.length > 0 ? availableClients : clients);
  const displayClients = baseClients.filter(client => {
    const companyName = getClientCompany(client);
    const matchesSearch = !searchQuery ||
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (client.website && client.website.toLowerCase().includes(searchQuery.toLowerCase()));

    // Exclude archived and churned clients from "all" view (they can still be accessed via specific filter)
    const matchesStatus = statusFilter === 'all'
      ? (client.status !== 'archived' && client.status !== 'churned')
      : client.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const recentClients = getRecentClients();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-3 h-3 text-green-400" />;
      case 'paused':
        return <Pause className="w-3 h-3 text-yellow-400" />;
      case 'prospect':
        return <Users className="w-3 h-3 text-blue-400" />;
      case 'onboarding':
        return <Users className="w-3 h-3 text-purple-400" />;
      default:
        return <AlertCircle className="w-3 h-3 text-red-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'paused':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'prospect':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'onboarding':
        return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      default:
        return 'text-red-400 bg-red-500/10 border-red-500/20';
    }
  };

  const handleContextMenu = (e: React.MouseEvent, clientId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenuPosition({ x: e.clientX, y: e.clientY });
    setShowContextMenu(clientId);
  };

  const handleEditClient = (clientId: string) => {
    startEditingClient(clientId);
    setShowContextMenu(null);
    setShowModal(false);
  };

  const handleArchiveClient = async (clientId: string) => {
    if (window.confirm('Are you sure you want to archive this client?')) {
      try {
        const success = await archiveClient(clientId);
        if (success) {
          setShowContextMenu(null);
        }
      } catch (error) {
        console.error('Failed to archive client:', error);
      }
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    if (window.confirm('Are you sure you want to permanently delete this client? This action cannot be undone.')) {
      try {
        const success = await deleteClient(clientId);
        if (success) {
          setShowContextMenu(null);
        }
      } catch (error) {
        console.error('Failed to delete client:', error);
      }
    }
  };

  const handleExportClient = (clientId: string) => {
    const data = exportClientData(clientId);
    if (data) {
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `client-${clientId}-export.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    setShowContextMenu(null);
  };

  const handleExportAllClients = () => {
    const data = exportAllClients();
    if (data) {
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `all-clients-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleImportClients = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        try {
          const text = await file.text();
          const success = await importClientData(text);
          if (success) {
            alert('Clients imported successfully!');
          }
        } catch (error) {
          console.error('Import error:', error);
          alert('Failed to import clients. Please check the file format.');
        }
      }
    };
    input.click();
  };

  // Close context menu on click outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowContextMenu(null);
    };
    
    if (showContextMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showContextMenu]);

  if (isCollapsed) {
    return (
      <div className="px-2 py-3 border-b border-gray-700/50 relative" ref={dropdownRef}>
        <div className="flex items-center justify-center gap-1">
          <motion.button
            onClick={() => setShowModal(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-800/80 border border-gray-600/50 hover:border-purple-500/50 transition-all relative"
            title={selectedClient ? selectedClient.name : 'Select Client'}
          >
            <Building className="w-4 h-4 text-purple-400" />
            {selectedClient && (
              <div className="absolute -top-1 -right-1">
                {getStatusIcon(selectedClient.status)}
              </div>
            )}
          </motion.button>

          {/* Add Client Button - Collapsed - Navigates to CRM Onboarding */}
          <motion.button
            onClick={() => navigate('/dashboard/crm?tab=onboarding')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-purple-600 hover:bg-purple-500 transition-all"
            title="Add New Client"
          >
            <Plus className="w-4 h-4 text-white" />
          </motion.button>
        </div>
      </div>
    );
  }

  // Compact mode for header dropdown
  if (compact) {
    return (
      <div className="bg-gray-900/98 backdrop-blur-xl border border-gray-700/50 rounded-xl shadow-2xl overflow-hidden" ref={dropdownRef}>
        {/* Header */}
        <div className="p-3 border-b border-gray-700/50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Building className="w-4 h-4 text-purple-400" />
              <span className="text-white font-medium text-sm">Switch Client</span>
            </div>
            <span className="text-gray-500 text-xs">{displayClients.length} clients</span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clients..."
              className="w-full pl-9 pr-4 py-2 bg-gray-800/80 border border-gray-700/50 rounded-lg text-white text-sm focus:ring-2 focus:ring-purple-500/50 focus:border-transparent placeholder-gray-500"
              autoFocus
            />
          </div>
        </div>

        {/* Client List */}
        <div className="max-h-64 overflow-y-auto">
          {(isLoading || comprehensiveLoading) && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
            </div>
          )}

          {!isLoading && !comprehensiveLoading && displayClients.length === 0 && (
            <div className="text-center py-6 px-4">
              <Building className="w-6 h-6 mx-auto mb-2 text-gray-600" />
              <p className="text-gray-500 text-sm">No clients found</p>
            </div>
          )}

          {!isLoading && !comprehensiveLoading && displayClients.length > 0 && (
            <div className="p-2 space-y-1">
              {displayClients.slice(0, 8).map((client) => (
                <motion.button
                  key={client.id}
                  onClick={async () => {
                    if (comprehensiveClients.length > 0) {
                      await switchToClient(client.id);
                    } else {
                      setSelectedClient(client.id);
                    }
                    onClose?.();
                  }}
                  whileHover={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-lg transition-all ${
                    selectedClient?.id === client.id
                      ? 'bg-purple-500/20 border border-purple-500/30'
                      : 'hover:bg-gray-800/50'
                  }`}
                >
                  {/* Avatar */}
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                    {client.name.charAt(0).toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm font-medium truncate">{client.name}</span>
                      {selectedClient?.id === client.id && (
                        <CheckCircle className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        client.status === 'active' ? 'bg-green-500' :
                        client.status === 'paused' ? 'bg-yellow-500' :
                        client.status === 'prospect' ? 'bg-blue-500' : 'bg-gray-500'
                      }`} />
                      <span className="capitalize">{client.status}</span>
                      {client.industry && (
                        <>
                          <span className="text-gray-600">•</span>
                          <span className="truncate">{client.industry}</span>
                        </>
                      )}
                    </div>
                  </div>
                </motion.button>
              ))}

              {displayClients.length > 8 && (
                <div className="text-center py-2">
                  <span className="text-gray-500 text-xs">+{displayClients.length - 8} more clients</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-2 border-t border-gray-700/50">
          <motion.button
            onClick={() => {
              navigate('/dashboard/crm?tab=onboarding');
              onClose?.();
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full flex items-center justify-center gap-2 py-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 rounded-lg text-purple-300 text-sm font-medium transition-all"
          >
            <Plus className="w-4 h-4" />
            Add New Client
          </motion.button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3 py-3 border-b border-gray-700/50" ref={dropdownRef}>
      <div className="flex items-center gap-2">
        {/* Client Selector */}
        <motion.button
          onClick={() => setShowModal(true)}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-600/50 hover:border-purple-500/50 transition-all group"
          disabled={isLoading}
        >
          <div className="relative flex-shrink-0">
            <Building className="w-4 h-4 text-purple-400" />
            {selectedClient && (
              <div className="absolute -top-1 -right-1">
                {getStatusIcon(selectedClient.status)}
              </div>
            )}
          </div>
          <div className="flex-1 text-left min-w-0">
            {selectedClient ? (
              <p className="text-white text-sm font-medium truncate">
                {selectedClient.name}
              </p>
            ) : (
              <p className="text-gray-400 text-sm">Select Client</p>
            )}
          </div>
          <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-white transition-colors flex-shrink-0" />
        </motion.button>

        {/* Add Client Button - Navigates to CRM Onboarding */}
        <motion.button
          onClick={() => navigate('/dashboard/crm?tab=onboarding')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-purple-600 hover:bg-purple-500 transition-all flex-shrink-0"
          title="Add New Client"
        >
          <Plus className="w-5 h-5 text-white" />
        </motion.button>
      </div>

        {/* Portal for Client Selection Modal */}
        {showModal && createPortal(
          <AnimatePresence>
            <div className="fixed inset-0 z-[80] flex items-start justify-center pt-20">
              {/* Backdrop */}
              <div
                className="fixed inset-0 bg-black/30 backdrop-blur-sm"
                onClick={() => setShowModal(false)}
              />

              {/* Modal Content */}
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="relative z-[1] bg-gray-900/98 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden w-full max-w-lg mx-4"
                style={{
                  marginLeft: isCollapsed ? 'calc(5rem + 1rem)' : 'calc(16rem + 1rem)'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="p-4 border-b border-white/10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <Building className="w-5 h-5 text-purple-400" />
                      <span className="text-white font-medium">Select Client</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={handleExportAllClients}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        title="Export All Clients"
                      >
                        <Download className="w-4 h-4 text-gray-400 hover:text-white" />
                      </button>
                      <button
                        onClick={handleImportClients}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        title="Import Clients"
                      >
                        <Upload className="w-4 h-4 text-gray-400 hover:text-white" />
                      </button>
                      <span className="text-gray-400 text-xs">
                        {displayClients.length} of {baseClients.length}
                      </span>
                      <button
                        onClick={() => setShowModal(false)}
                        className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4 text-gray-400 hover:text-white" />
                      </button>
                    </div>
                  </div>

                  {/* Search and Filters */}
                  <div className="flex items-center space-x-3">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search clients..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    <div className="relative">
                      <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as any)}
                        className="pl-10 pr-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="onboarding">Onboarding</option>
                        <option value="paused">Paused</option>
                        <option value="prospect">Prospect</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="max-h-96 overflow-y-auto relative">
                  {/* Loading Overlay */}
                  {(isLoading || comprehensiveLoading) && (
                    <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center z-10">
                      <div className="text-center">
                        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                        <p className="text-white text-sm font-medium">
                          {isLoading ? 'Loading clients...' : 'Switching client...'}
                        </p>
                        <p className="text-gray-400 text-xs mt-1">Please wait</p>
                      </div>
                    </div>
                  )}

                  {/* Error Display */}
                  {comprehensiveError && (
                    <div className="p-4 mx-4 mt-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-red-300 text-sm font-medium">Error</p>
                          <p className="text-red-400 text-xs">{comprehensiveError}</p>
                        </div>
                        <button
                          onClick={() => clearError()}
                          className="text-red-400 hover:text-red-300 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {isLoading && !comprehensiveLoading ? (
                    <div className="text-center py-8">
                      <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <p className="text-gray-400 text-sm">Loading clients...</p>
                    </div>
                  ) : (
                    <div className="p-2">
                      {/* Recent Clients */}
                      {recentClients.length > 0 && searchQuery === '' && statusFilter === 'all' && (
                        <div className="mb-4">
                          <div className="flex items-center space-x-2 px-2 py-1 mb-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-400 text-sm font-medium">Recent</span>
                          </div>
                          <div className="space-y-1">
                            {recentClients.slice(0, 3).map((client) => (
                              <motion.button
                                key={`recent-${client.id}`}
                                onClick={async () => {
                                  if (comprehensiveClients.length > 0) {
                                    await switchToClient(client.id);
                                  } else {
                                    setSelectedClient(client.id);
                                  }
                                  setShowModal(false);
                                }}
                                onContextMenu={(e) => handleContextMenu(e, client.id)}
                                whileHover={{ scale: 1.01, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                                className={`w-full text-left p-3 rounded-lg transition-all mb-1 ${
                                  selectedClient?.id === client.id
                                    ? 'bg-purple-500/20 border border-purple-500/30'
                                    : 'hover:bg-white/5'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3 flex-1">
                                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                      <span className="text-white font-bold text-xs">{client.name.charAt(0)}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center space-x-2">
                                        <h4 className="text-white font-medium text-sm truncate">{client.name}</h4>
                                        <span className={`px-1.5 py-0.5 text-xs rounded-full border font-medium ${getStatusColor(client.status)}`}>
                                          {client.status}
                                        </span>
                                      </div>
                                      <p className="text-gray-400 text-xs truncate">{getClientCompany(client)}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Star className="w-3 h-3 text-yellow-400" />
                                    {selectedClient?.id === client.id && (
                                      <CheckCircle className="w-4 h-4 text-purple-400 flex-shrink-0" />
                                    )}
                                  </div>
                                </div>
                              </motion.button>
                            ))}
                          </div>
                          <div className="border-t border-gray-700/50 my-3"></div>
                        </div>
                      )}

                      {/* All Clients */}
                      {displayClients.length === 0 ? (
                        <div className="text-center py-8 px-4">
                          <Building className="w-8 h-8 mx-auto mb-2 text-gray-500" />
                          <p className="text-gray-400 text-sm">
                            {searchQuery || statusFilter !== 'all' ? 'No clients match your search' : 'No clients yet'}
                          </p>
                        </div>
                      ) : (
                        <>
                          {(searchQuery !== '' || statusFilter !== 'all' || recentClients.length === 0) && (
                            <div className="flex items-center space-x-2 px-2 py-1 mb-2">
                              <Building className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-400 text-sm font-medium">
                                {searchQuery || statusFilter !== 'all' ? 'Search Results' : 'All Clients'}
                              </span>
                            </div>
                          )}
                          <div className="space-y-1">
                            {displayClients.map((client, index) => (
                              <motion.div
                                key={client.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="relative"
                              >
                                <motion.button
                                  onClick={async () => {
                                    if (comprehensiveClients.length > 0) {
                                      await switchToClient(client.id);
                                    } else {
                                      setSelectedClient(client.id);
                                    }
                                    setShowModal(false);
                                  }}
                                  onContextMenu={(e) => handleContextMenu(e, client.id)}
                                  whileHover={{ scale: 1.01, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                                  whileTap={{ scale: 0.99 }}
                                  className={`w-full text-left p-4 rounded-xl transition-all mb-2 last:mb-0 relative group ${
                                    selectedClient?.id === client.id
                                      ? 'bg-purple-500/20 border border-purple-500/30'
                                      : 'hover:bg-white/5'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3 flex-1">
                                      {/* Client Avatar */}
                                      <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <span className="text-white font-bold text-sm">
                                          {client.name.charAt(0)}
                                        </span>
                                      </div>
                                      
                                      {/* Client Info */}
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center space-x-2 mb-1">
                                          <h3 className="text-white font-medium truncate">{client.name}</h3>
                                          <span className={`px-2 py-0.5 text-xs rounded-full border font-medium ${getStatusColor(client.status)}`}>
                                            {client.status}
                                          </span>
                                        </div>
                                        
                                        <div className="flex items-center space-x-4 text-xs text-gray-400">
                                          {client.website && (
                                            <div className="flex items-center space-x-1">
                                              <Globe className="w-3 h-3" />
                                              <span className="truncate">{client.website.replace(/^https?:\/\//, '')}</span>
                                            </div>
                                          )}
                                          {client.industry && (
                                            <span className="text-purple-300">{client.industry}</span>
                                          )}
                                        </div>
                                        
                                        {/* Quick Stats */}
                                        {(() => {
                                          // Handle different client types - ComprehensiveClient has business.monthly_retainer
                                          // Handle both camelCase (backend) and snake_case (legacy) property names
                                          const businessData = 'business' in client ? client.business : undefined;
                                          const monthlyBudget = businessData?.monthly_retainer ?? businessData?.monthlyRetainer ?? ('monthly_retainer' in client ? (client as any).monthly_retainer : undefined);
                                          const analyticsData = 'analytics' in client ? client.analytics : undefined;
                                          const performanceMetrics = analyticsData?.performance_metrics ?? analyticsData?.performanceMetrics;
                                          const performanceScore = performanceMetrics?.revenue?.growth_rate ?? performanceMetrics?.revenue?.growthRate;
                                          // Get currency from client data (default to INR for Indian users)
                                          const currency = businessData?.currency || 'INR';
                                          const currencySymbol = currency === 'INR' ? '₹' : '$';
                                          const locale = currency === 'INR' ? 'en-IN' : 'en-US';
                                          return (monthlyBudget || performanceScore !== undefined) ? (
                                            <div className="flex items-center space-x-3 mt-2 text-xs">
                                              {monthlyBudget && (
                                                <div className="flex items-center space-x-1 text-green-400">
                                                  <DollarSign className="w-3 h-3" />
                                                  <span>{currencySymbol}{monthlyBudget.toLocaleString(locale)}/mo</span>
                                                </div>
                                              )}
                                              {performanceScore !== undefined && (
                                                <div className="flex items-center space-x-1 text-blue-400">
                                                  <TrendingUp className="w-3 h-3" />
                                                  <span>{Math.round(performanceScore)}% growth</span>
                                                </div>
                                              )}
                                            </div>
                                          ) : null;
                                        })()}
                                        
                                        {/* Services Preview - only for ComprehensiveClient */}
                                        {'business' in client && client.business?.services && client.business.services.length > 0 && (
                                          <div className="flex items-center space-x-1 mt-2">
                                            {client.business.services.slice(0, 2).map((service: string) => (
                                              <span
                                                key={service}
                                                className="px-2 py-0.5 text-xs bg-gray-800/50 text-gray-300 rounded-md"
                                              >
                                                {service}
                                              </span>
                                            ))}
                                            {client.business.services.length > 2 && (
                                              <span className="text-gray-500 text-xs">
                                                +{client.business.services.length - 2} more
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    
                                    <div className="flex items-center space-x-2">
                                      {/* Context Menu Button */}
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleContextMenu(e, client.id);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-600 rounded"
                                      >
                                        <MoreVertical className="w-4 h-4 text-gray-400" />
                                      </button>
                                      
                                      {/* Selection Indicator */}
                                      {selectedClient?.id === client.id && (
                                        <CheckCircle className="w-5 h-5 text-purple-400 flex-shrink-0" />
                                      )}
                                    </div>
                                  </div>
                                </motion.button>
                              </motion.div>
                            ))}
                          </div>
                        </>
                      )}

                    </div>
                  )}
                </div>

              </motion.div>

              {/* Context Menu */}
              {showContextMenu && createPortal(
                <div
                  className="fixed z-[99999] bg-gray-800 border border-gray-600 rounded-lg shadow-2xl py-2 min-w-[200px]"
                  style={{
                    left: contextMenuPosition.x,
                    top: contextMenuPosition.y,
                  }}
                >
                  <button
                    onClick={() => handleEditClient(showContextMenu)}
                    className="w-full flex items-center space-x-3 px-4 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-700 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Edit Client</span>
                  </button>
                  <button
                    onClick={() => handleExportClient(showContextMenu)}
                    className="w-full flex items-center space-x-3 px-4 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-700 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Data</span>
                  </button>
                  <div className="border-t border-gray-600 my-1"></div>
                  <button
                    onClick={() => handleArchiveClient(showContextMenu)}
                    className="w-full flex items-center space-x-3 px-4 py-2 text-left text-yellow-300 hover:text-yellow-200 hover:bg-gray-700 transition-colors"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Archive</span>
                  </button>
                  <button
                    onClick={() => handleDeleteClient(showContextMenu)}
                    className="w-full flex items-center space-x-3 px-4 py-2 text-left text-red-300 hover:text-red-200 hover:bg-gray-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>,
                document.body
              )}
            </div>
          </AnimatePresence>,
          document.body
        )}

        {/* Add New Client Modal */}
        {showAddClientForm && createPortal(
          <AnimatePresence>
            <div className="fixed inset-0 z-[90] flex items-center justify-center">
              {/* Backdrop */}
              <div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm"
                onClick={() => {
                  setShowAddClientForm(false);
                  setFormData(initialFormState);
                  setFormError(null);
                }}
              />

              {/* Modal Content */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="relative z-[1] bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden w-full max-w-lg mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="p-6 border-b border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                        <UserPlus className="w-5 h-5 text-purple-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-white">Add New Client</h2>
                        <p className="text-sm text-gray-400">Enter client details to get started</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setShowAddClientForm(false);
                        setFormData(initialFormState);
                        setFormError(null);
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <X className="w-5 h-5 text-gray-400 hover:text-white" />
                    </button>
                  </div>
                </div>

                {/* Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFormError(null);

                    // Validation
                    if (!formData.name.trim()) {
                      setFormError('Client name is required');
                      return;
                    }
                    if (!formData.email.trim()) {
                      setFormError('Email is required');
                      return;
                    }

                    setIsSubmitting(true);

                    try {
                      // Use camelCase to match backend schema
                      const clientData = {
                        name: formData.name.trim(),
                        company: formData.company.trim() || formData.name.trim(),
                        website: formData.website.trim() || undefined,
                        industry: formData.industry.trim() || 'Other',
                        companySize: 'small' as const,
                        status: 'onboarding',
                        contact: {
                          primaryName: formData.name.trim(),
                          primaryEmail: formData.email.trim(),
                          primaryPhone: formData.phone.trim() || undefined,
                          address: {
                            country: 'India',
                          },
                          timezone: 'Asia/Kolkata',
                        },
                        business: {
                          currency: 'INR',
                          services: [],
                          goals: [],
                          targetKeywords: [],
                          targetAudience: '',
                          competitors: [],
                        },
                      };

                      const success = await addClient(clientData);

                      if (success) {
                        setShowAddClientForm(false);
                        setFormData(initialFormState);
                      } else {
                        setFormError('Failed to create client. Please try again.');
                      }
                    } catch (error: any) {
                      setFormError(error.message || 'An error occurred');
                    } finally {
                      setIsSubmitting(false);
                    }
                  }}
                  className="p-6 space-y-4"
                >
                  {/* Error Message */}
                  {formError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                      <p className="text-sm text-red-400">{formError}</p>
                    </div>
                  )}

                  {/* Client Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Client Name <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="John Doe or Company Name"
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {/* Company */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Company Name
                    </label>
                    <div className="relative">
                      <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={formData.company}
                        onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                        placeholder="Company Inc."
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Email <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="client@example.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Phone
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+91 98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {/* Website */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Website
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="url"
                        value={formData.website}
                        onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                        placeholder="https://example.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {/* Industry */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Industry
                    </label>
                    <select
                      value={formData.industry}
                      onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))}
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      disabled={isSubmitting}
                    >
                      <option value="">Select Industry</option>
                      <option value="Technology">Technology</option>
                      <option value="E-commerce">E-commerce</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Finance">Finance</option>
                      <option value="Education">Education</option>
                      <option value="Real Estate">Real Estate</option>
                      <option value="Manufacturing">Manufacturing</option>
                      <option value="Retail">Retail</option>
                      <option value="Food & Beverage">Food & Beverage</option>
                      <option value="Travel & Hospitality">Travel & Hospitality</option>
                      <option value="Professional Services">Professional Services</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4">
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileHover={{ scale: isSubmitting ? 1 : 1.02 }}
                      whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
                      className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-600/50 disabled:cursor-not-allowed text-white font-medium rounded-lg flex items-center justify-center space-x-2 transition-colors"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Creating Client...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-5 h-5" />
                          <span>Add Client</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export default memo(ClientSwitcher);