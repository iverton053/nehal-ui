import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  Mail,
  Phone,
  MapPin,
  Building,
  Calendar,
  Activity,
  Target,
  TrendingUp,
  User,
  Edit,
  Trash2,
  Star,
  Clock,
  MessageSquare,
  BarChart3,
  Settings,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  ExternalLink,
  UserPlus,
  Tags,
  Zap,
  Database,
  FileText,
  Link2
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
// PipelineManager, BehavioralScoring, LeadAssignment REMOVED - use external CRM
import LeadEnrichment from './LeadEnrichment';
import NurtureSequences from './NurtureSequences';
import CrossPlatformRetargeting from './CrossPlatformRetargeting';
import QuoteProposalBuilder from './QuoteProposalBuilder';
import ContactQuickActions from './ContactQuickActions';
import SendCampaignFromCRM from './SendCampaignFromCRM';
import EmailActivityTimeline from './EmailActivityTimeline';
import FinancialActivityTimeline from './FinancialActivityTimeline';
import ClientOnboarding from './ClientOnboarding';
// OnboardingProgressWidget removed - functionality consolidated into ClientOnboarding
import CreateAdAudienceModal from './CreateAdAudienceModal';
import CRMConnectionManager from '../integrations/CRMConnectionManager';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { SelectClientEmptyState } from '../common';
import { useFormPersistence } from '../../hooks/useFormPersistence';
import { useTabState } from '../../hooks/useSectionState';

interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  leadScore: number;
  lifecycleStage: string;
  leadStatus: string;
  lastActivityDate?: Date;
  contactOwner: {
    firstName: string;
    lastName: string;
    email: string;
  };
  tags: string[];
  originalSource: string;
  createdAt: Date;
  dataQuality: {
    score: number;
    completeness: number;
  };
  // External CRM data (from HubSpot, Zoho, Salesforce)
  externalCrm?: {
    provider: 'hubspot' | 'zoho' | 'salesforce';
    externalId: string;
    syncedAt?: Date;
    crmData?: {
      owner?: { id: string; name?: string; email?: string };
      lifecycleStage?: string;
      leadScore?: number;
      lastModified?: Date;
    };
  };
}

interface CRMFilters {
  query: string;
  leadStatus: string;
  lifecycleStage: string;
  contactOwner: string;
  leadScoreMin: number;
  leadScoreMax: number;
  source: string;
  tags: string[];
}

const EnhancedCRMManager: React.FC = () => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();

  // Handle tab query parameter for direct navigation
  const [searchParams, setSearchParams] = useSearchParams();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(false);

  // Get initial tab from URL params if present (for direct navigation)
  const getInitialTab = useCallback(() => {
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    return tabParam || 'contacts';
  }, []);

  // Use persisted tab state - survives section switching
  // Initial value from URL param takes precedence, then falls back to persisted state
  const [activeTab, setActiveTab] = useTabState('crm-manager', getInitialTab());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'cards' | 'table'>('table');
  const [showQuoteBuilder, setShowQuoteBuilder] = useState(false);
  const [selectedDealForQuote, setSelectedDealForQuote] = useState<string | null>(null);
  const [showSendCampaign, setShowSendCampaign] = useState(false);
  const [selectedContactsForCampaign, setSelectedContactsForCampaign] = useState<string[]>([]);
  const [showCreateAdAudience, setShowCreateAdAudience] = useState(false);

  const [showMobileDropdown, setShowMobileDropdown] = useState(false);

  // New contact form state
  const [newContactData, setNewContactData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    jobTitle: '',
    lifecycleStage: 'lead',
    leadStatus: 'new',
    tags: '',
    originalSource: 'website'
  });
  const [isCreatingContact, setIsCreatingContact] = useState(false);
  const [createContactError, setCreateContactError] = useState<string | null>(null);

  // Settings state
  const [settings, setSettings] = useState({
    autoAssignLeads: true,
    emailNotifications: true,
    leadScoring: true
  });

  // Close mobile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showMobileDropdown && !target.closest('.mobile-dropdown-container')) {
        setShowMobileDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMobileDropdown]);

  // Handle tab query parameter changes (for direct navigation from Add Client button)
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
      // Clear the param from URL after applying it
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Handle action query parameter (for quick create from header NewButton)
  useEffect(() => {
    const actionParam = searchParams.get('action');
    if (actionParam === 'new') {
      setShowCreateModal(true);
      // Clear the param from URL after applying it
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Use form persistence for filters to keep them across section switches
  const { formData: filters, setFormData: setFilters } = useFormPersistence<CRMFilters>(
    'crm-filters',
    {
      query: '',
      leadStatus: '',
      lifecycleStage: '',
      contactOwner: '',
      leadScoreMin: 0,
      leadScoreMax: 100,
      source: '',
      tags: []
    }
  );

  const [analytics, setAnalytics] = useState({
    totalContacts: 0,
    newThisMonth: 0,
    hotLeads: 0,
    avgLeadScore: 0,
    conversionRate: 0,
    byLifecycleStage: [] as { name: string; value: number; color: string }[],
    byLeadStatus: [] as { name: string; value: number }[],
    recentActivity: [] as { date: string; contacts: number; activities: number }[]
  });

  // Load contacts from selected client's CRM data
  useEffect(() => {
    if (!selectedClient) {
      setContacts([]);
      return;
    }

    // Get contacts from client's CRM data
    const clientContacts = selectedClient.crm?.contacts || [];

    // Transform to Contact interface format
    const transformedContacts: Contact[] = clientContacts.map((contact: any, index: number) => ({
      id: contact.id || `contact-${index}`,
      firstName: contact.firstName || contact.name?.split(' ')[0] || '',
      lastName: contact.lastName || contact.name?.split(' ').slice(1).join(' ') || '',
      fullName: contact.fullName || contact.name || `${contact.firstName || ''} ${contact.lastName || ''}`.trim(),
      email: contact.email || '',
      phone: contact.phone || '',
      company: contact.company || selectedClient.company || '',
      jobTitle: contact.jobTitle || contact.title || '',
      leadScore: contact.leadScore || Math.floor(Math.random() * 50) + 50,
      lifecycleStage: contact.lifecycleStage || 'lead',
      leadStatus: contact.leadStatus || contact.status || 'new',
      lastActivityDate: contact.lastActivityDate ? new Date(contact.lastActivityDate) : new Date(),
      contactOwner: contact.contactOwner || { firstName: 'Unassigned', lastName: '', email: '' },
      tags: contact.tags || [],
      originalSource: contact.originalSource || contact.source || 'manual',
      createdAt: contact.createdAt ? new Date(contact.createdAt) : new Date(),
      dataQuality: contact.dataQuality || { score: 70, completeness: 60 }
    }));

    setContacts(transformedContacts);

    // Calculate analytics from contacts
    const totalContacts = transformedContacts.length;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const newThisMonth = transformedContacts.filter(c => c.createdAt >= thirtyDaysAgo).length;
    const hotLeads = transformedContacts.filter(c => c.leadScore >= 80).length;
    const avgLeadScore = totalContacts > 0
      ? Math.round(transformedContacts.reduce((sum, c) => sum + c.leadScore, 0) / totalContacts)
      : 0;

    // Calculate lifecycle stage distribution
    const lifecycleStages = ['lead', 'marketing_qualified_lead', 'sales_qualified_lead', 'opportunity', 'customer'];
    const stageColors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];
    const stageNames = ['Lead', 'MQL', 'SQL', 'Opportunity', 'Customer'];

    const byLifecycleStage = lifecycleStages.map((stage, i) => ({
      name: stageNames[i],
      value: transformedContacts.filter(c => c.lifecycleStage === stage).length,
      color: stageColors[i]
    }));

    // Calculate lead status distribution
    const leadStatuses = ['new', 'in_progress', 'connected', 'qualified', 'unqualified'];
    const statusNames = ['New', 'In Progress', 'Connected', 'Qualified', 'Unqualified'];

    const byLeadStatus = leadStatuses.map((status, i) => ({
      name: statusNames[i],
      value: transformedContacts.filter(c => c.leadStatus === status).length
    }));

    setAnalytics({
      totalContacts,
      newThisMonth,
      hotLeads,
      avgLeadScore,
      conversionRate: totalContacts > 0 ? Math.round((transformedContacts.filter(c => c.lifecycleStage === 'customer').length / totalContacts) * 100 * 10) / 10 : 0,
      byLifecycleStage,
      byLeadStatus,
      recentActivity: [] // This would need activity tracking data
    });
  }, [selectedClient]);

  // Filter contacts
  useEffect(() => {
    let filtered = contacts;

    if (filters.query) {
      const query = filters.query.toLowerCase();
      filtered = filtered.filter(contact => 
        contact.firstName.toLowerCase().includes(query) ||
        contact.lastName.toLowerCase().includes(query) ||
        contact.email.toLowerCase().includes(query) ||
        contact.company?.toLowerCase().includes(query) ||
        contact.jobTitle?.toLowerCase().includes(query)
      );
    }

    if (filters.leadStatus) {
      filtered = filtered.filter(contact => contact.leadStatus === filters.leadStatus);
    }

    if (filters.lifecycleStage) {
      filtered = filtered.filter(contact => contact.lifecycleStage === filters.lifecycleStage);
    }

    if (filters.leadScoreMin > 0 || filters.leadScoreMax < 100) {
      filtered = filtered.filter(contact => 
        contact.leadScore >= filters.leadScoreMin && contact.leadScore <= filters.leadScoreMax
      );
    }

    setFilteredContacts(filtered);
  }, [contacts, filters]);

  // Create contact handler
  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateContactError(null);

    // Validate required fields
    if (!newContactData.firstName.trim() || !newContactData.lastName.trim() || !newContactData.email.trim()) {
      setCreateContactError('First name, last name, and email are required');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newContactData.email)) {
      setCreateContactError('Please enter a valid email address');
      return;
    }

    setIsCreatingContact(true);

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/crm/contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          firstName: newContactData.firstName.trim(),
          lastName: newContactData.lastName.trim(),
          email: newContactData.email.trim().toLowerCase(),
          phone: newContactData.phone.trim() || undefined,
          company: newContactData.company.trim() || undefined,
          jobTitle: newContactData.jobTitle.trim() || undefined,
          lifecycleStage: newContactData.lifecycleStage,
          leadStatus: newContactData.leadStatus,
          tags: newContactData.tags.split(',').map(t => t.trim()).filter(Boolean),
          originalSource: newContactData.originalSource,
          clientId: selectedClient?.id
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create contact');
      }

      const result = await response.json();

      // Add new contact to list
      if (result.success && result.data) {
        const newContact: Contact = {
          id: result.data.id || result.data._id,
          firstName: result.data.firstName,
          lastName: result.data.lastName,
          fullName: `${result.data.firstName} ${result.data.lastName}`,
          email: result.data.email,
          phone: result.data.phone,
          company: result.data.company,
          jobTitle: result.data.jobTitle,
          leadScore: result.data.leadScore || 50,
          lifecycleStage: result.data.lifecycleStage,
          leadStatus: result.data.leadStatus,
          lastActivityDate: new Date(),
          contactOwner: { firstName: 'Me', lastName: '', email: '' },
          tags: result.data.tags || [],
          originalSource: result.data.originalSource,
          createdAt: new Date(),
          dataQuality: { score: 50, completeness: 50 }
        };
        setContacts(prev => [newContact, ...prev]);
      }

      // Reset form and close modal
      setNewContactData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        company: '',
        jobTitle: '',
        lifecycleStage: 'lead',
        leadStatus: 'new',
        tags: '',
        originalSource: 'website'
      });
      setShowCreateModal(false);
    } catch (error: any) {
      console.error('Error creating contact:', error);
      setCreateContactError(error.message || 'Failed to create contact. Please try again.');
    } finally {
      setIsCreatingContact(false);
    }
  };

  // Export handler with Iverton AI branding
  const handleExportData = async (format: 'csv' | 'json' | 'pdf' = 'csv') => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `iverton-crm-contacts-${timestamp}`;

    const exportData = filteredContacts.map(contact => ({
      'Name': contact.fullName,
      'Email': contact.email,
      'Phone': contact.phone,
      'Company': contact.company,
      'Job Title': contact.jobTitle,
      'Lead Score': contact.leadScore,
      'Lifecycle Stage': contact.lifecycleStage,
      'Lead Status': contact.leadStatus,
      'Source': contact.originalSource,
      'Created': contact.createdAt.toISOString().split('T')[0]
    }));

    if (format === 'csv') {
      let csvContent = '';
      csvContent += '# ================================================\n';
      csvContent += '# IVERTON AI - CRM Contacts Export\n';
      csvContent += '# ================================================\n';
      csvContent += `# Generated: ${new Date().toLocaleString()}\n`;
      csvContent += `# Total Contacts: ${exportData.length}\n`;
      csvContent += '# ================================================\n';
      csvContent += '#\n';

      const headers = Object.keys(exportData[0] || {});
      csvContent += headers.join(',') + '\n';
      exportData.forEach(row => {
        csvContent += headers.map(h => `"${row[h as keyof typeof row] || ''}"`).join(',') + '\n';
      });

      csvContent += '#\n';
      csvContent += '# ================================================\n';
      csvContent += '# Confidential - Iverton AI CRM\n';
      csvContent += '# https://ivertonai.com\n';
      csvContent += '# ================================================\n';

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (format === 'pdf') {
      const jsPDF = (await import('jspdf')).default;
      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      // Header
      pdf.setFillColor(124, 58, 237);
      pdf.rect(0, 0, pageWidth, 35, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text('IVERTON AI', 14, 15);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.text('CRM Contacts Export', 14, 25);

      pdf.setTextColor(0, 0, 0);
      let yPos = 50;

      pdf.setFontSize(10);
      pdf.text(`Total Contacts: ${filteredContacts.length}`, 14, yPos);
      pdf.text(`Hot Leads (80+): ${filteredContacts.filter(c => c.leadScore >= 80).length}`, 100, yPos);
      yPos += 15;

      // Table
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Name', 14, yPos);
      pdf.text('Email', 60, yPos);
      pdf.text('Company', 120, yPos);
      pdf.text('Score', 170, yPos);
      yPos += 6;

      pdf.setFont('helvetica', 'normal');
      filteredContacts.slice(0, 30).forEach(c => {
        if (yPos > pageHeight - 30) { pdf.addPage(); yPos = 20; }
        pdf.text(c.fullName.substring(0, 25), 14, yPos);
        pdf.text(c.email.substring(0, 30), 60, yPos);
        pdf.text((c.company || '').substring(0, 25), 120, yPos);
        pdf.text(c.leadScore.toString(), 170, yPos);
        yPos += 5;
      });

      // Footer
      pdf.setFontSize(8);
      pdf.setTextColor(100, 100, 100);
      pdf.text('Confidential - Iverton AI CRM', 14, pageHeight - 10);
      pdf.text('https://ivertonai.com', pageWidth - 50, pageHeight - 10);

      pdf.save(`${filename}.pdf`);
    } else {
      const jsonExport = {
        reportInfo: {
          generator: 'Iverton AI CRM',
          generatedAt: new Date().toISOString(),
          totalContacts: exportData.length,
          confidential: true
        },
        contacts: exportData
      };
      const blob = new Blob([JSON.stringify(jsonExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const tabs = [
    { id: 'connections', label: 'CRM Connections', icon: Link2 },
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'onboarding', label: 'Client Onboarding', icon: UserPlus },
    { id: 'enrichment', label: 'Lead Enrichment', icon: Database },
    { id: 'nurture', label: 'Nurture Sequences', icon: Mail },
    { id: 'retargeting', label: 'Cross-Platform Retargeting', icon: RefreshCw },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'activities', label: 'Activities', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const lifecycleStages = [
    { value: '', label: 'All Stages' },
    { value: 'subscriber', label: 'Subscriber' },
    { value: 'lead', label: 'Lead' },
    { value: 'marketing_qualified_lead', label: 'Marketing Qualified Lead' },
    { value: 'sales_qualified_lead', label: 'Sales Qualified Lead' },
    { value: 'opportunity', label: 'Opportunity' },
    { value: 'customer', label: 'Customer' }
  ];

  const leadStatuses = [
    { value: '', label: 'All Statuses' },
    { value: 'new', label: 'New' },
    { value: 'open', label: 'Open' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'connected', label: 'Connected' },
    { value: 'qualified', label: 'Qualified' },
    { value: 'unqualified', label: 'Unqualified' }
  ];

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return 'bg-green-600/20 border-green-500/30 text-green-400';
    if (score >= 60) return 'bg-yellow-600/20 border-yellow-500/30 text-yellow-400';
    return 'bg-red-600/20 border-red-500/30 text-red-400';
  };

  const formatDate = (date: Date) => {
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
      Math.ceil((date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
      'day'
    );
  };

  // Show empty state if no client selected, EXCEPT for the onboarding tab
  // The onboarding tab is where you add new clients, so it must always be accessible
  if (!selectedClient && activeTab !== 'onboarding') {
    return (
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
              <Users className="w-8 h-8 text-purple-400" />
              <span>CRM</span>
            </h1>
            <p className="text-gray-400 mt-1">Manage your agency's leads, prospects, and client relationships</p>
          </div>
        </motion.div>

        {/* Tab to access onboarding */}
        <div className="glass-effect rounded-xl p-2">
          <nav className="flex space-x-2">
            <button
              onClick={() => setActiveTab('onboarding')}
              className="flex items-center space-x-2 px-4 py-3 rounded-lg bg-purple-600 text-white"
            >
              <UserPlus className="w-5 h-5" />
              <span className="font-medium">Client Onboarding</span>
            </button>
            <button
              disabled
              className="flex items-center space-x-2 px-4 py-3 rounded-lg text-gray-500 cursor-not-allowed"
            >
              <Users className="w-5 h-5" />
              <span className="font-medium">Contacts</span>
              <span className="text-xs">(Select client first)</span>
            </button>
          </nav>
        </div>

        <SelectClientEmptyState section="crm" />
      </div>
    );
  }

  // Special case: onboarding tab without selected client
  if (!selectedClient && activeTab === 'onboarding') {
    return (
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
              <Users className="w-8 h-8 text-purple-400" />
              <span>CRM</span>
            </h1>
            <p className="text-gray-400 mt-1">Manage your agency's leads, prospects, and client relationships</p>
          </div>
        </motion.div>

        {/* Tab Navigation - Limited when no client */}
        <div className="glass-effect rounded-xl p-2">
          <nav className="flex space-x-2">
            <button
              onClick={() => setActiveTab('onboarding')}
              className="flex items-center space-x-2 px-4 py-3 rounded-lg bg-purple-600 text-white"
            >
              <UserPlus className="w-5 h-5" />
              <span className="font-medium">Client Onboarding</span>
            </button>
            <button
              disabled
              className="flex items-center space-x-2 px-4 py-3 rounded-lg text-gray-500 cursor-not-allowed"
            >
              <Users className="w-5 h-5" />
              <span className="font-medium">Other tabs</span>
              <span className="text-xs">(Select client first)</span>
            </button>
          </nav>
        </div>

        {/* Onboarding Content */}
        <div className="mt-6">
          <ClientOnboarding
            onSuccess={(data) => {
              console.log('Onboarding successful:', data);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <Users className="w-8 h-8 text-purple-400" />
            <span>CRM</span>
          </h1>
          <p className="text-gray-400 mt-1">Manage your agency's leads, prospects, and client relationships</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="relative group">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center space-x-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </motion.button>
            <div className="absolute right-0 mt-1 w-32 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
              <button
                onClick={() => handleExportData('pdf')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-t-lg text-sm"
              >
                PDF Report
              </button>
              <button
                onClick={() => handleExportData('csv')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm"
              >
                CSV
              </button>
              <button
                onClick={() => handleExportData('json')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-b-lg text-sm"
              >
                JSON
              </button>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center space-x-2 transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>Import</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowQuoteBuilder(true)}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg flex items-center space-x-2 transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Create Quote</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowSendCampaign(true)}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg flex items-center space-x-2 transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span>Send Campaign</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowCreateAdAudience(true)}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg flex items-center space-x-2 transition-colors"
          >
            <Target className="w-4 h-4" />
            <span>Ad Audience</span>
          </motion.button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Contact</span>
          </button>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-5 gap-4"
      >
        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-8 h-8 text-blue-400" />
            <ArrowUpRight className="w-4 h-4 text-green-400" />
          </div>
          <h3 className="text-sm font-medium text-gray-400">Total Contacts</h3>
          <p className="text-2xl font-bold text-white">{analytics.totalContacts.toLocaleString()}</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <UserPlus className="w-8 h-8 text-green-400" />
            <span className="text-xs text-green-400">+{analytics.newThisMonth}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400">New This Month</h3>
          <p className="text-2xl font-bold text-white">{analytics.newThisMonth}</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <Zap className="w-8 h-8 text-orange-400" />
            <Star className="w-4 h-4 text-orange-400" />
          </div>
          <h3 className="text-sm font-medium text-gray-400">Hot Leads</h3>
          <p className="text-2xl font-bold text-white">{analytics.hotLeads}</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 text-purple-400" />
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <h3 className="text-sm font-medium text-gray-400">Avg Lead Score</h3>
          <p className="text-2xl font-bold text-white">{analytics.avgLeadScore}</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-green-400" />
            <ArrowUpRight className="w-4 h-4 text-green-400" />
          </div>
          <h3 className="text-sm font-medium text-gray-400">Conversion Rate</h3>
          <p className="text-2xl font-bold text-white">{analytics.conversionRate}%</p>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <div className="glass-effect rounded-xl p-2">
        {/* Desktop Navigation - Hidden on mobile */}
        <nav className="hidden lg:flex space-x-2 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isDeprecated = 'deprecated' in tab && tab.deprecated;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-3 rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-purple-600 text-white'
                    : isDeprecated
                    ? 'text-gray-500 hover:text-gray-400 hover:bg-gray-700/50'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
                {isDeprecated && (
                  <span className="ml-1 px-1.5 py-0.5 text-xs bg-yellow-500/20 text-yellow-400 rounded">
                    Legacy
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Mobile/Tablet Navigation - Horizontal scroll on medium, dropdown on small */}
        <nav className="lg:hidden">
          {/* Tablet - Horizontal scroll */}
          <div className="hidden md:flex space-x-2 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800 pb-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isDeprecated = 'deprecated' in tab && tab.deprecated;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors whitespace-nowrap flex-shrink-0 text-sm ${
                    activeTab === tab.id
                      ? 'bg-purple-600 text-white'
                      : isDeprecated
                      ? 'text-gray-500 hover:text-gray-400 hover:bg-gray-700/50'
                      : 'text-gray-400 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="font-medium">{tab.label}</span>
                  {isDeprecated && (
                    <span className="ml-1 px-1 py-0.5 text-xs bg-yellow-500/20 text-yellow-400 rounded">
                      Legacy
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile - Dropdown */}
          <div className="md:hidden relative mobile-dropdown-container">
            <button
              onClick={() => setShowMobileDropdown(!showMobileDropdown)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-lg bg-gray-700 text-white hover:bg-gray-600 transition-colors"
            >
              <div className="flex items-center space-x-2">
                {(() => {
                  const activeTabData = tabs.find(tab => tab.id === activeTab);
                  const Icon = activeTabData?.icon || Users;
                  return (
                    <>
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{activeTabData?.label || 'Contacts'}</span>
                    </>
                  );
                })()}
              </div>
              <motion.div
                animate={{ rotate: showMobileDropdown ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </motion.div>
            </button>

            <AnimatePresence>
              {showMobileDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-50 max-h-64 overflow-y-auto"
                >
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setShowMobileDropdown(false);
                        }}
                        className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                          activeTab === tab.id
                            ? 'bg-purple-600 text-white'
                            : 'text-gray-300 hover:text-white hover:bg-gray-700'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{tab.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
        >
          {/* CRM Connections Tab */}
          {activeTab === 'connections' && (
            <div className="mt-6">
              <CRMConnectionManager />
            </div>
          )}

          {/* Contacts Tab */}
          {activeTab === 'contacts' && (
            <div className="space-y-6">
              {/* Filters */}
              <div className="glass-effect rounded-xl p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search contacts..."
                      value={filters.query}
                      onChange={(e) => setFilters(prev => ({ ...prev, query: e.target.value }))}
                      className="w-full pl-10 pr-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <select
                    value={filters.lifecycleStage}
                    onChange={(e) => setFilters(prev => ({ ...prev, lifecycleStage: e.target.value }))}
                    className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {lifecycleStages.map(stage => (
                      <option key={stage.value} value={stage.value}>{stage.label}</option>
                    ))}
                  </select>

                  <select
                    value={filters.leadStatus}
                    onChange={(e) => setFilters(prev => ({ ...prev, leadStatus: e.target.value }))}
                    className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {leadStatuses.map(status => (
                      <option key={status.value} value={status.value}>{status.label}</option>
                    ))}
                  </select>

                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-400">Score:</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={filters.leadScoreMin}
                      onChange={(e) => setFilters(prev => ({ ...prev, leadScoreMin: parseInt(e.target.value) }))}
                      className="flex-1"
                    />
                    <span className="text-sm text-white w-8">{filters.leadScoreMin}</span>
                  </div>
                </div>
              </div>

              {/* Contacts Table */}
              <div className="glass-effect rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-800">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Contact</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Company</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Stage</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Score</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Owner</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Last Activity</th>
                        <th className="px-6 py-4 text-right text-xs font-medium text-gray-200 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {filteredContacts.map((contact, index) => (
                        <motion.tr
                          key={contact.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="hover:bg-gray-800/30 transition-colors"
                        >
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10">
                                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
                                  <span className="text-sm font-medium text-white">
                                    {contact.firstName[0]}{contact.lastName[0]}
                                  </span>
                                </div>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-white">{contact.fullName}</div>
                                <div className="text-sm text-gray-400">{contact.email}</div>
                              </div>
                            </div>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-white">{contact.company || 'No Company'}</div>
                            <div className="text-sm text-gray-300">{contact.jobTitle || 'No Title'}</div>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-purple-600/20 text-purple-400">
                              {contact.lifecycleStage.replace(/_/g, ' ')}
                            </span>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <span className={`text-sm font-bold ${getScoreColor(contact.leadScore)}`}>
                                {contact.leadScore}
                              </span>
                              <div className="ml-2 w-16 bg-gray-700 rounded-full h-2">
                                <div 
                                  className={`h-2 rounded-full ${contact.leadScore >= 80 ? 'bg-green-400' : contact.leadScore >= 60 ? 'bg-yellow-400' : 'bg-red-400'}`}
                                  style={{ width: `${contact.leadScore}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                            {contact.contactOwner.firstName} {contact.contactOwner.lastName}
                          </td>

                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            {contact.lastActivityDate ? formatDate(contact.lastActivityDate) : 'No activity'}
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex items-center justify-end space-x-2">
                              <ContactQuickActions
                                contact={contact}
                                onEmailSent={(emailData) => console.log('Email sent:', emailData)}
                                onCallLogged={(callData) => console.log('Call logged:', callData)}
                                onMeetingScheduled={(meetingData) => console.log('Meeting scheduled:', meetingData)}
                                onDocumentShared={(documentData) => console.log('Document shared:', documentData)}
                              />
                              <button
                                onClick={() => setSelectedContact(contact)}
                                className="text-purple-400 hover:text-purple-300 p-1 rounded ml-2"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button className="text-blue-400 hover:text-blue-300 p-1 rounded">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button className="text-red-400 hover:text-red-300 p-1 rounded">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Client Onboarding Tab */}
          {activeTab === 'onboarding' && (
            <div className="mt-6">
              <ClientOnboarding
                onSuccess={(data) => {
                  console.log('Onboarding successful:', data);
                }}
              />
            </div>
          )}

          {/* Lead Enrichment Tab */}
          {activeTab === 'enrichment' && (
            <div className="mt-6">
              <LeadEnrichment />
            </div>
          )}

          {/* Nurture Sequences Tab */}
          {activeTab === 'nurture' && (
            <div className="mt-6">
              <NurtureSequences />
            </div>
          )}

          {/* Cross-Platform Retargeting Tab */}
          {activeTab === 'retargeting' && (
            <div className="mt-6">
              <CrossPlatformRetargeting />
            </div>
          )}

          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Lifecycle Stage Distribution */}
              <div className="glass-effect rounded-xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6">Lifecycle Stage Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={analytics.byLifecycleStage}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={120}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {analytics.byLifecycleStage.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-4">
                  {analytics.byLifecycleStage.map((stage, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stage.color }}></div>
                      <span className="text-sm text-gray-300">{stage.name}</span>
                      <span className="text-sm text-white font-medium">{stage.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Activity Trends */}
              <div className="glass-effect rounded-xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6">Activity Trends</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.recentActivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="date" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1F2937',
                        border: '1px solid #374151',
                        borderRadius: '0.5rem'
                      }}
                    />
                    <Line type="monotone" dataKey="contacts" stroke="#8b5cf6" strokeWidth={2} />
                    <Line type="monotone" dataKey="activities" stroke="#06b6d4" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Activities Tab */}
          {activeTab === 'activities' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-white">Activity Timeline</h3>
                  <p className="text-gray-300">All contact activities and interactions</p>
                </div>
                <div className="flex items-center space-x-3">
                  <select className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500">
                    <option value="all">All Activities</option>
                    <option value="email">Emails</option>
                    <option value="call">Calls</option>
                    <option value="meeting">Meetings</option>
                    <option value="note">Notes</option>
                  </select>
                  <button className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center space-x-2 transition-colors">
                    <Plus className="w-4 h-4" />
                    <span>Log Activity</span>
                  </button>
                </div>
              </div>

              <div className="glass-effect rounded-xl p-6">
                <div className="space-y-4">
                  {[
                    { id: 1, type: 'email', contact: 'John Smith', subject: 'Follow-up on demo', time: '2 hours ago', icon: Mail, color: 'blue' },
                    { id: 2, type: 'call', contact: 'Maria Garcia', subject: 'Discovery call completed', time: '5 hours ago', icon: Phone, color: 'green' },
                    { id: 3, type: 'meeting', contact: 'David Chen', subject: 'Product demo scheduled', time: '1 day ago', icon: Calendar, color: 'purple' },
                    { id: 4, type: 'note', contact: 'John Smith', subject: 'Added notes about pricing discussion', time: '2 days ago', icon: MessageSquare, color: 'yellow' },
                    { id: 5, type: 'email', contact: 'Maria Garcia', subject: 'Sent proposal document', time: '3 days ago', icon: Mail, color: 'blue' },
                  ].map((activity) => (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start space-x-4 p-4 hover:bg-gray-700/30 rounded-lg transition-colors"
                    >
                      <div className={`flex-shrink-0 w-10 h-10 rounded-full bg-${activity.color}-600/20 flex items-center justify-center`}>
                        <activity.icon className={`w-5 h-5 text-${activity.color}-400`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-white">{activity.subject}</p>
                          <span className="text-xs text-gray-300">{activity.time}</span>
                        </div>
                        <p className="text-sm text-gray-300 mt-1">{activity.contact}</p>
                      </div>
                      <button className="text-gray-400 hover:text-white p-1 rounded">
                        <Eye className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="glass-effect rounded-xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6">CRM Settings</h3>

                <div className="space-y-6">
                  {/* General Settings */}
                  <div>
                    <h4 className="text-lg font-medium text-white mb-4">General Settings</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-white">Auto-assign new leads</p>
                          <p className="text-xs text-gray-400">Automatically assign new leads based on rules</p>
                        </div>
                        <button
                          onClick={() => setSettings(prev => ({ ...prev, autoAssignLeads: !prev.autoAssignLeads }))}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            settings.autoAssignLeads ? 'bg-purple-600' : 'bg-gray-600'
                          }`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            settings.autoAssignLeads ? 'translate-x-6' : 'translate-x-1'
                          }`} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-white">Email notifications</p>
                          <p className="text-xs text-gray-400">Receive email alerts for new activities</p>
                        </div>
                        <button
                          onClick={() => setSettings(prev => ({ ...prev, emailNotifications: !prev.emailNotifications }))}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            settings.emailNotifications ? 'bg-purple-600' : 'bg-gray-600'
                          }`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            settings.emailNotifications ? 'translate-x-6' : 'translate-x-1'
                          }`} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-white">Lead scoring</p>
                          <p className="text-xs text-gray-400">Enable automatic lead scoring</p>
                        </div>
                        <button
                          onClick={() => setSettings(prev => ({ ...prev, leadScoring: !prev.leadScoring }))}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            settings.leadScoring ? 'bg-purple-600' : 'bg-gray-600'
                          }`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            settings.leadScoring ? 'translate-x-6' : 'translate-x-1'
                          }`} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Data Management */}
                  <div className="pt-6 border-t border-gray-700">
                    <h4 className="text-lg font-medium text-white mb-4">Data Management</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <button className="flex items-center space-x-3 p-4 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors">
                        <Download className="w-5 h-5 text-blue-400" />
                        <div className="text-left">
                          <p className="text-sm font-medium text-white">Export Contacts</p>
                          <p className="text-xs text-gray-400">Download all contact data</p>
                        </div>
                      </button>

                      <button className="flex items-center space-x-3 p-4 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors">
                        <Upload className="w-5 h-5 text-green-400" />
                        <div className="text-left">
                          <p className="text-sm font-medium text-white">Import Contacts</p>
                          <p className="text-xs text-gray-400">Upload CSV or Excel file</p>
                        </div>
                      </button>

                      <button className="flex items-center space-x-3 p-4 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors">
                        <RefreshCw className="w-5 h-5 text-purple-400" />
                        <div className="text-left">
                          <p className="text-sm font-medium text-white">Sync Data</p>
                          <p className="text-xs text-gray-400">Sync with external systems</p>
                        </div>
                      </button>

                      <button className="flex items-center space-x-3 p-4 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors">
                        <Database className="w-5 h-5 text-yellow-400" />
                        <div className="text-left">
                          <p className="text-sm font-medium text-white">Data Quality</p>
                          <p className="text-xs text-gray-400">Clean and deduplicate</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Integrations */}
                  <div className="pt-6 border-t border-gray-700">
                    <h4 className="text-lg font-medium text-white mb-4">Integrations</h4>
                    <div className="space-y-3">
                      {[
                        { name: 'Email Provider', status: 'connected', icon: Mail, color: 'green' },
                        { name: 'Calendar Sync', status: 'connected', icon: Calendar, color: 'green' },
                        { name: 'Zapier', status: 'disconnected', icon: Zap, color: 'gray' },
                        { name: 'Slack', status: 'disconnected', icon: MessageSquare, color: 'gray' },
                      ].map((integration, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-700/30 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <integration.icon className={`w-5 h-5 text-${integration.color}-400`} />
                            <div>
                              <p className="text-sm font-medium text-white">{integration.name}</p>
                              <p className="text-xs text-gray-400 capitalize">{integration.status}</p>
                            </div>
                          </div>
                          <button className={`px-3 py-1 rounded-lg text-sm ${
                            integration.status === 'connected'
                              ? 'bg-red-600/20 text-red-400 hover:bg-red-600/30'
                              : 'bg-blue-600/20 text-blue-400 hover:bg-blue-600/30'
                          }`}>
                            {integration.status === 'connected' ? 'Disconnect' : 'Connect'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Custom Fields */}
                  <div className="pt-6 border-t border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-medium text-white">Custom Fields</h4>
                      <button className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm flex items-center space-x-1">
                        <Plus className="w-4 h-4" />
                        <span>Add Field</span>
                      </button>
                    </div>
                    <div className="space-y-2">
                      {[
                        { name: 'Industry', type: 'dropdown', required: true },
                        { name: 'Budget', type: 'number', required: false },
                        { name: 'Decision Date', type: 'date', required: false },
                      ].map((field, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <Tags className="w-4 h-4 text-gray-400" />
                            <div>
                              <p className="text-sm font-medium text-white">{field.name}</p>
                              <p className="text-xs text-gray-400">{field.type} {field.required && '• Required'}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button className="text-gray-400 hover:text-white p-1 rounded">
                              <Edit className="w-4 h-4" />
                            </button>
                            <button className="text-gray-400 hover:text-red-400 p-1 rounded">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Quote/Proposal Builder Modal */}
      {showQuoteBuilder && (
        <QuoteProposalBuilder
          dealId={selectedDealForQuote || undefined}
          onSave={(quote) => {
            console.log('Quote saved:', quote);
            setShowQuoteBuilder(false);
            setSelectedDealForQuote(null);
          }}
          onClose={() => {
            setShowQuoteBuilder(false);
            setSelectedDealForQuote(null);
          }}
        />
      )}

      {/* Send Campaign Modal */}
      {showSendCampaign && (
        <SendCampaignFromCRM
          preselectedContactIds={selectedContactsForCampaign}
          onClose={() => {
            setShowSendCampaign(false);
            setSelectedContactsForCampaign([]);
          }}
        />
      )}

      {/* Create Ad Audience Modal */}
      <CreateAdAudienceModal
        isOpen={showCreateAdAudience}
        onClose={() => setShowCreateAdAudience(false)}
        contacts={contacts.map(c => ({
          id: c.id,
          name: c.fullName || `${c.firstName} ${c.lastName}`,
          email: c.email,
          phone: c.phone,
          company: c.company,
          position: c.jobTitle,
          source: c.originalSource as any || 'other',
          status: c.lifecycleStage as any || 'active',
          tags: c.tags || [],
          notes: '',
          created_at: c.createdAt?.toISOString() || new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_contact: c.lastActivityDate?.toISOString() || new Date().toISOString(),
          lead_score: c.leadScore || 0,
          lifetime_value: 0,
        }))}
        onSuccess={(audienceId, audienceName) => {
          setShowCreateAdAudience(false);
        }}
      />

      {/* Contact Detail View Modal */}
      <AnimatePresence>
        {selectedContact && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedContact(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-effect rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white flex items-center space-x-3">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
                    <span className="text-lg font-medium text-white">
                      {selectedContact.firstName[0]}{selectedContact.lastName[0]}
                    </span>
                  </div>
                  <div>
                    <span>{selectedContact.fullName}</span>
                    <p className="text-sm text-gray-400 font-normal">{selectedContact.company}</p>
                  </div>
                </h3>
                <button
                  onClick={() => setSelectedContact(null)}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Contact Information */}
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-400 mb-3">Contact Information</h4>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-400">Email</p>
                          <p className="text-sm text-white">{selectedContact.email}</p>
                        </div>
                      </div>
                      {selectedContact.phone && (
                        <div className="flex items-center space-x-3">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-400">Phone</p>
                            <p className="text-sm text-white">{selectedContact.phone}</p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center space-x-3">
                        <Building className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-400">Company</p>
                          <p className="text-sm text-white">{selectedContact.company || 'No Company'}</p>
                        </div>
                      </div>
                      {selectedContact.jobTitle && (
                        <div className="flex items-center space-x-3">
                          <User className="w-4 h-4 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-400">Job Title</p>
                            <p className="text-sm text-white">{selectedContact.jobTitle}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-400 mb-3">Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedContact.tags.map((tag, index) => (
                        <span key={index} className="px-2 py-1 bg-purple-600/20 text-purple-400 rounded-full text-xs">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Metrics */}
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-400 mb-3">Metrics</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-700/30 rounded-lg p-3">
                        <p className="text-xs text-gray-400">Lead Score</p>
                        <p className={`text-2xl font-bold ${getScoreColor(selectedContact.leadScore)}`}>
                          {selectedContact.leadScore}
                        </p>
                      </div>
                      <div className="bg-gray-700/30 rounded-lg p-3">
                        <p className="text-xs text-gray-400">Data Quality</p>
                        <p className="text-2xl font-bold text-white">{selectedContact.dataQuality.score}%</p>
                      </div>
                      <div className="bg-gray-700/30 rounded-lg p-3">
                        <p className="text-xs text-gray-400">Lifecycle Stage</p>
                        <p className="text-sm font-medium text-white">{selectedContact.lifecycleStage.replace(/_/g, ' ')}</p>
                      </div>
                      <div className="bg-gray-700/30 rounded-lg p-3">
                        <p className="text-xs text-gray-400">Lead Status</p>
                        <p className="text-sm font-medium text-white">{selectedContact.leadStatus}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-400 mb-3">Contact Owner</h4>
                    <div className="bg-gray-700/30 rounded-lg p-3">
                      <p className="text-sm font-medium text-white">
                        {selectedContact.contactOwner.firstName} {selectedContact.contactOwner.lastName}
                      </p>
                      <p className="text-xs text-gray-400">{selectedContact.contactOwner.email}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* External CRM Data */}
              {selectedContact.externalCrm && (
                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                    <Link2 className="w-4 h-4" />
                    Synced from {selectedContact.externalCrm.provider.charAt(0).toUpperCase() + selectedContact.externalCrm.provider.slice(1)}
                  </h4>
                  <div className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-xl p-4 border border-blue-500/20">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-400">External ID</p>
                        <p className="text-sm font-mono text-white">{selectedContact.externalCrm.externalId}</p>
                      </div>
                      {selectedContact.externalCrm.syncedAt && (
                        <div>
                          <p className="text-xs text-gray-400">Last Synced</p>
                          <p className="text-sm text-white">
                            {new Date(selectedContact.externalCrm.syncedAt).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                      {selectedContact.externalCrm.crmData?.owner && (
                        <div>
                          <p className="text-xs text-gray-400">CRM Owner</p>
                          <p className="text-sm text-white">
                            {selectedContact.externalCrm.crmData.owner.name || selectedContact.externalCrm.crmData.owner.email}
                          </p>
                        </div>
                      )}
                      {selectedContact.externalCrm.crmData?.lifecycleStage && (
                        <div>
                          <p className="text-xs text-gray-400">CRM Lifecycle Stage</p>
                          <p className="text-sm text-white capitalize">
                            {selectedContact.externalCrm.crmData.lifecycleStage.replace(/_/g, ' ')}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 pt-3 border-t border-blue-500/20 flex items-center justify-between">
                      <span className="text-xs text-blue-400">Data from external CRM is read-only</span>
                      <a
                        href="#"
                        className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
                        onClick={(e) => {
                          e.preventDefault();
                          // Would open external CRM link
                        }}
                      >
                        View in {selectedContact.externalCrm.provider.charAt(0).toUpperCase() + selectedContact.externalCrm.provider.slice(1)}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* Activity Timeline */}
              <div className="mt-6">
                <h4 className="text-sm font-medium text-gray-400 mb-3">Recent Activity</h4>
                <EmailActivityTimeline
                  contactEmail={selectedContact.email}
                  activities={[]}
                  engagementScore={selectedContact.leadScore}
                  totalOpens={0}
                  totalClicks={0}
                />
              </div>

              {/* Financial Activity Timeline */}
              <div className="mt-6">
                <FinancialActivityTimeline
                  contactId={selectedContact.id}
                  showFilters={true}
                  maxItems={5}
                />
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-700">
                <button
                  onClick={() => setSelectedContact(null)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Close
                </button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  Edit Contact
                </button>
                <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                  Send Email
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create/Edit Contact Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-effect rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white">Add New Contact</h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleCreateContact} className="space-y-4">
                {createContactError && (
                  <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
                    {createContactError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={newContactData.firstName}
                      onChange={(e) => setNewContactData(prev => ({ ...prev, firstName: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="John"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={newContactData.lastName}
                      onChange={(e) => setNewContactData(prev => ({ ...prev, lastName: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="Smith"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={newContactData.email}
                    onChange={(e) => setNewContactData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="john.smith@company.com"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={newContactData.phone}
                      onChange={(e) => setNewContactData(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="+1-555-123-4567"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Company
                    </label>
                    <input
                      type="text"
                      value={newContactData.company}
                      onChange={(e) => setNewContactData(prev => ({ ...prev, company: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="TechCorp Inc."
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={newContactData.jobTitle}
                    onChange={(e) => setNewContactData(prev => ({ ...prev, jobTitle: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="CTO"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Lifecycle Stage
                    </label>
                    <select
                      value={newContactData.lifecycleStage}
                      onChange={(e) => setNewContactData(prev => ({ ...prev, lifecycleStage: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {lifecycleStages.map(stage => (
                        <option key={stage.value} value={stage.value}>{stage.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Lead Status
                    </label>
                    <select
                      value={newContactData.leadStatus}
                      onChange={(e) => setNewContactData(prev => ({ ...prev, leadStatus: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {leadStatuses.map(status => (
                        <option key={status.value} value={status.value}>{status.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Tags
                  </label>
                  <input
                    type="text"
                    value={newContactData.tags}
                    onChange={(e) => setNewContactData(prev => ({ ...prev, tags: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="enterprise, hot-lead, technology (comma separated)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Original Source
                  </label>
                  <select
                    value={newContactData.originalSource}
                    onChange={(e) => setNewContactData(prev => ({ ...prev, originalSource: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="website">Website</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="referral">Referral</option>
                    <option value="email">Email Campaign</option>
                    <option value="social">Social Media</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-700">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setCreateContactError(null);
                    }}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                    disabled={isCreatingContact}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingContact}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCreatingContact ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Creating...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Create Contact</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EnhancedCRMManager;