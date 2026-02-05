import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  Mail,
  UserPlus,
  UserMinus,
  Edit,
  Trash2,
  Tag,
  Calendar,
  TrendingUp,
  TrendingDown,
  Eye,
  MoreHorizontal,
  Check,
  X,
  AlertCircle,
  FileText,
  UserCheck,
  UserX,
  MapPin,
  Globe,
  Smartphone,
  Monitor,
  Settings,
  Target,
  Activity,
  AlertTriangle,
  Grid,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Database
} from 'lucide-react'
import { useEmailMarketingStore } from '../../stores/emailMarketingStore'
import type { EmailSubscriber, EmailList } from '../../types/emailMarketing'
import { useAuthContext } from '../../hooks/useAuthContext'
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore'
import AddEditSubscriberModal from './AddEditSubscriberModal'
import ImportSubscribersModal from './ImportSubscribersModal'
import CRMImportModal from './CRMImportModal'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'

interface SubscriberManagerProps {
  selectedListId?: string
}

type ViewMode = 'list' | 'cards' | 'analytics'
type FilterStatus = 'all' | 'active' | 'unsubscribed' | 'bounced' | 'pending'

const SubscriberManager: React.FC<SubscriberManagerProps> = ({ selectedListId }) => {
  const { 
    subscribers, 
    lists, 
    isLoading,
    error,
    loadSubscribers,
    loadLists,
    createSubscriber,
    updateSubscriber,
    deleteSubscriber,
    bulkUnsubscribe,
    updateSubscriberTags,
    importSubscribers
  } = useEmailMarketingStore()

  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [selectedListFilter, setSelectedListFilter] = useState(selectedListId || 'all')
  const [selectedSubscribers, setSelectedSubscribers] = useState<string[]>([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [showCrmImportModal, setShowCrmImportModal] = useState(false)
  const [editingSubscriber, setEditingSubscriber] = useState<EmailSubscriber | null>(null)
  const [sortBy, setSortBy] = useState<'created_at' | 'email' | 'name' | 'last_activity'>('created_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(50)

  // Get auth context for agency/user IDs
  const { teamId, userId } = useAuthContext()
  const effectiveAgencyId = teamId || userId || 'default'

  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore()
  const clientId = selectedClient?.id

  useEffect(() => {
    if (clientId) {
      loadSubscribers(effectiveAgencyId, clientId)
      loadLists(effectiveAgencyId, clientId)
    }
  }, [effectiveAgencyId, clientId, loadSubscribers, loadLists])

  // Filter and sort subscribers
  const filteredSubscribers = subscribers
    .filter(subscriber => {
      const matchesSearch = subscriber.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (subscriber.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
                           (subscriber.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
      
      const matchesStatus = statusFilter === 'all' || subscriber.status === statusFilter
      const matchesList = selectedListFilter === 'all' || subscriber.list_ids?.includes(selectedListFilter)
      
      return matchesSearch && matchesStatus && matchesList
    })
    .sort((a, b) => {
      let aValue: any, bValue: any
      
      switch (sortBy) {
        case 'email':
          aValue = a.email
          bValue = b.email
          break
        case 'name':
          aValue = `${a.firstName || ''} ${a.lastName || ''}`.trim() || a.email
          bValue = `${b.firstName || ''} ${b.lastName || ''}`.trim() || b.email
          break
        case 'last_activity':
          aValue = a.lastEngagementAt ? new Date(a.lastEngagementAt) : new Date(0)
          bValue = b.lastEngagementAt ? new Date(b.lastEngagementAt) : new Date(0)
          break
        case 'created_at':
        default:
          aValue = new Date(a.createdAt)
          bValue = new Date(b.createdAt)
          break
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      }
    })

  // Pagination
  const totalPages = Math.ceil(filteredSubscribers.length / itemsPerPage)
  const paginatedSubscribers = filteredSubscribers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  // Statistics - calculate real values from subscriber data
  const activeSubscribers = subscribers.filter(s => s.status === 'active');
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Calculate growth: % of subscribers added in last 30 days
  const recentSubscribers = subscribers.filter(s => {
    const createdAt = s.createdAt ? new Date(s.createdAt) : null;
    return createdAt && createdAt >= thirtyDaysAgo;
  });
  const growthRate = subscribers.length > 0
    ? ((recentSubscribers.length / subscribers.length) * 100)
    : 0;

  // Calculate engagement: % of active subscribers with recent opens/clicks
  const engagedSubscribers = activeSubscribers.filter(s => {
    const lastOpen = s.last_open_at ? new Date(s.last_open_at) : null;
    const lastClick = s.last_click_at ? new Date(s.last_click_at) : null;
    const lastEngagement = lastOpen && lastClick
      ? (lastOpen > lastClick ? lastOpen : lastClick)
      : (lastOpen || lastClick);
    return lastEngagement && lastEngagement >= thirtyDaysAgo;
  });
  const engagementRate = activeSubscribers.length > 0
    ? ((engagedSubscribers.length / activeSubscribers.length) * 100)
    : 0;

  const stats = {
    total: subscribers.length,
    subscribed: activeSubscribers.length,
    unsubscribed: subscribers.filter(s => s.status === 'unsubscribed').length,
    bounced: subscribers.filter(s => s.status === 'bounced').length,
    pending: subscribers.filter(s => s.status === 'pending').length,
    growth: Math.round(growthRate * 10) / 10,
    engagement: Math.round(engagementRate * 10) / 10
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSubscribers(paginatedSubscribers.map(s => s.id))
    } else {
      setSelectedSubscribers([])
    }
  }

  const handleSelectSubscriber = (subscriberId: string, checked: boolean) => {
    if (checked) {
      setSelectedSubscribers(prev => [...prev, subscriberId])
    } else {
      setSelectedSubscribers(prev => prev.filter(id => id !== subscriberId))
    }
  }

  const handleBulkAction = async (action: 'delete' | 'unsubscribe' | 'resubscribe' | 'add_to_list') => {
    if (selectedSubscribers.length === 0) return

    try {
      switch (action) {
        case 'delete':
          // Delete subscribers one by one
          for (const subscriberId of selectedSubscribers) {
            await deleteSubscriber(subscriberId)
          }
          break
        case 'unsubscribe':
          await bulkUnsubscribe(selectedSubscribers)
          break
        case 'resubscribe':
          // Reactivate subscribers by updating them individually
          for (const subscriberId of selectedSubscribers) {
            await updateSubscriber(subscriberId, { status: 'active' })
          }
          break
      }
      setSelectedSubscribers([])
    } catch (error) {
      console.error('Bulk action failed:', error)
    }
  }

  const handleExport = async (format: 'csv' | 'excel' | 'json' | 'pdf' = 'csv') => {
    const filename = `iverton-subscribers-${selectedClient?.name?.replace(/[^a-z0-9]/gi, '_') || 'export'}-${new Date().toISOString().split('T')[0]}`
    const exportData = filteredSubscribers.map(subscriber => ({
      email: subscriber.email,
      firstName: subscriber.firstName || '',
      lastName: subscriber.lastName || '',
      status: subscriber.status,
      createdAt: subscriber.createdAt,
      lastEngagementAt: subscriber.lastEngagementAt || '',
      tags: subscriber.tags?.join(', ') || ''
    }))

    switch (format) {
      case 'excel':
        exportSubscribersAsExcel(exportData, filename)
        break
      case 'json':
        exportSubscribersAsJSON(exportData, filename)
        break
      case 'pdf':
        exportSubscribersAsPDF(exportData, filename)
        break
      case 'csv':
      default:
        exportSubscribersAsCSV(exportData, filename)
        break
    }
  }

  const exportSubscribersAsCSV = (data: any[], filename: string) => {
    const csvHeaders = ['Email', 'First Name', 'Last Name', 'Status', 'Created At', 'Last Engagement', 'Tags']
    const csvRows = data.map(s => [
      s.email, s.firstName, s.lastName, s.status, s.createdAt, s.lastEngagementAt, s.tags
    ])

    // Iverton AI branded CSV export
    let csvContent = ''
    csvContent += '# ================================================\n'
    csvContent += '# IVERTON AI - Email Subscriber Export\n'
    csvContent += '# ================================================\n'
    csvContent += `# Client: ${selectedClient?.name || 'N/A'}\n`
    csvContent += `# Generated: ${new Date().toLocaleString()}\n`
    csvContent += `# Total Subscribers: ${data.length}\n`
    csvContent += '# ================================================\n'
    csvContent += '#\n'

    // Headers and data rows
    csvContent += [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n')

    // Add branding footer
    csvContent += '\n#\n'
    csvContent += '# ================================================\n'
    csvContent += '# Confidential - Iverton AI Email Marketing\n'
    csvContent += '# https://ivertonai.com\n'
    csvContent += '# ================================================\n'

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportSubscribersAsExcel = (data: any[], filename: string) => {
    const workbook = XLSX.utils.book_new()

    // Info sheet
    const infoData = [
      ['Iverton AI Email Marketing'],
      ['Subscriber Export'],
      ['Generated', new Date().toLocaleString()],
      ['Client', selectedClient?.name || 'N/A'],
      ['Total Subscribers', data.length],
    ]
    const infoSheet = XLSX.utils.aoa_to_sheet(infoData)
    XLSX.utils.book_append_sheet(workbook, infoSheet, 'Report Info')

    // Subscribers sheet
    const subscriberData = data.map(s => ({
      'Email': s.email,
      'First Name': s.firstName,
      'Last Name': s.lastName,
      'Status': s.status,
      'Created At': s.createdAt,
      'Last Engagement': s.lastEngagementAt,
      'Tags': s.tags
    }))
    const subscribersSheet = XLSX.utils.json_to_sheet(subscriberData)
    XLSX.utils.book_append_sheet(workbook, subscribersSheet, 'Subscribers')

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}.xlsx`
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportSubscribersAsJSON = (data: any[], filename: string) => {
    const exportObj = {
      reportInfo: {
        generator: 'Iverton AI Email Marketing',
        generatedAt: new Date().toISOString(),
        client: selectedClient?.name || null,
        totalSubscribers: data.length,
      },
      subscribers: data
    }
    const jsonString = JSON.stringify(exportObj, null, 2)
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportSubscribersAsPDF = async (data: any[], filename: string) => {
    const jsPDF = (await import('jspdf')).default
    const pdf = new jsPDF()
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    let yPos = 20

    // Header with Iverton AI branding
    pdf.setFillColor(124, 58, 237) // Purple
    pdf.rect(0, 0, pageWidth, 35, 'F')
    pdf.setTextColor(255, 255, 255)
    pdf.setFontSize(20)
    pdf.setFont('helvetica', 'bold')
    pdf.text('IVERTON AI', 14, 15)
    pdf.setFontSize(12)
    pdf.setFont('helvetica', 'normal')
    pdf.text('Email Marketing - Subscriber Export', 14, 25)

    // Reset text color
    pdf.setTextColor(0, 0, 0)
    yPos = 50

    // Report metadata
    pdf.setFontSize(10)
    pdf.setTextColor(100, 100, 100)
    pdf.text(`Client: ${selectedClient?.name || 'N/A'}`, 14, yPos)
    pdf.text(`Generated: ${new Date().toLocaleString()}`, 14, yPos + 6)
    pdf.text(`Total Subscribers: ${data.length}`, 14, yPos + 12)
    yPos += 25

    // Summary stats
    const activeCount = data.filter(s => s.status === 'active').length
    const unsubscribedCount = data.filter(s => s.status === 'unsubscribed').length
    pdf.setFontSize(12)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(0, 0, 0)
    pdf.text('Summary', 14, yPos)
    yPos += 8
    pdf.setFontSize(10)
    pdf.setFont('helvetica', 'normal')
    pdf.text(`Active: ${activeCount}`, 14, yPos)
    pdf.text(`Unsubscribed: ${unsubscribedCount}`, 80, yPos)
    yPos += 15

    // Table header
    pdf.setFontSize(9)
    pdf.setFont('helvetica', 'bold')
    pdf.setFillColor(240, 240, 240)
    pdf.rect(14, yPos - 4, pageWidth - 28, 8, 'F')
    pdf.text('Email', 16, yPos)
    pdf.text('Name', 80, yPos)
    pdf.text('Status', 130, yPos)
    pdf.text('Created', 165, yPos)
    yPos += 10

    // Table rows
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    data.slice(0, 40).forEach((row) => {
      if (yPos > pageHeight - 30) {
        pdf.addPage()
        yPos = 20
      }
      pdf.text(row.email.substring(0, 35), 16, yPos)
      pdf.text(`${row.firstName} ${row.lastName}`.substring(0, 25), 80, yPos)
      pdf.text(row.status, 130, yPos)
      pdf.text(row.createdAt?.split('T')[0] || '', 165, yPos)
      yPos += 6
    })

    if (data.length > 40) {
      yPos += 5
      pdf.setTextColor(100, 100, 100)
      pdf.text(`... and ${data.length - 40} more subscribers`, 14, yPos)
    }

    // Footer
    pdf.setFontSize(8)
    pdf.setTextColor(100, 100, 100)
    pdf.text('Confidential - Iverton AI Email Marketing', 14, pageHeight - 10)
    pdf.text('https://ivertonai.com', pageWidth - 50, pageHeight - 10)

    pdf.save(`${filename}.pdf`)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      case 'unsubscribed': return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
      case 'bounced': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'pending': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'complained': return 'bg-orange-500/10 text-orange-400 border-orange-500/20'
      case 'suppressed': return 'bg-purple-500/10 text-purple-400 border-purple-500/20'
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <UserCheck className="w-3 h-3" />
      case 'unsubscribed': return <UserX className="w-3 h-3" />
      case 'bounced': return <AlertCircle className="w-3 h-3" />
      case 'pending': return <UserPlus className="w-3 h-3" />
      case 'complained': return <AlertTriangle className="w-3 h-3" />
      case 'suppressed': return <UserMinus className="w-3 h-3" />
      default: return <Users className="w-3 h-3" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Subscriber Management</h2>
          <p className="text-gray-400">Managing subscribers for <span className="text-purple-400 font-medium">{selectedClient.name}</span></p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowCrmImportModal(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
          >
            <Database className="w-4 h-4" />
            <span>Import from CRM</span>
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2"
          >
            <Upload className="w-4 h-4" />
            <span>Import CSV</span>
          </button>
          
          <div className="relative group">
            <button
              disabled={filteredSubscribers.length === 0}
              className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
            <div className="absolute right-0 mt-1 w-32 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={() => handleExport('csv')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-t-lg text-sm"
              >
                CSV
              </button>
              <button
                onClick={() => handleExport('excel')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm"
              >
                Excel
              </button>
              <button
                onClick={() => handleExport('json')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm"
              >
                JSON
              </button>
              <button
                onClick={() => handleExport('pdf')}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-b-lg text-sm"
              >
                PDF
              </button>
            </div>
          </div>
          
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subscriber</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Total</p>
              <p className="text-2xl font-bold text-white">{stats.total.toLocaleString()}</p>
            </div>
            <Users className="w-8 h-8 text-purple-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Subscribed</p>
              <p className="text-2xl font-bold text-emerald-400">{stats.subscribed.toLocaleString()}</p>
            </div>
            <UserCheck className="w-8 h-8 text-emerald-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Unsubscribed</p>
              <p className="text-2xl font-bold text-gray-400">{stats.unsubscribed.toLocaleString()}</p>
            </div>
            <UserX className="w-8 h-8 text-gray-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Bounced</p>
              <p className="text-2xl font-bold text-red-400">{stats.bounced.toLocaleString()}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Growth</p>
              <p className="text-2xl font-bold text-blue-400">+{stats.growth}%</p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-400" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Engagement</p>
              <p className="text-2xl font-bold text-purple-400">{stats.engagement}%</p>
            </div>
            <Activity className="w-8 h-8 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="glass-effect rounded-xl p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search subscribers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 w-full bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-400"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center space-x-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
              className="px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="unsubscribed">Unsubscribed</option>
              <option value="bounced">Bounced</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={selectedListFilter}
              onChange={(e) => setSelectedListFilter(e.target.value)}
              className="px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white"
            >
              <option value="all">All Lists</option>
              {lists.map(list => (
                <option key={list.id} value={list.id}>{list.name}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white"
            >
              <option value="created_at">Date Added</option>
              <option value="email">Email</option>
              <option value="name">Name</option>
              <option value="last_activity">Last Activity</option>
            </select>

            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-3 py-2 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors text-gray-300"
              title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <Users className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'cards' ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('analytics')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'analytics' ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedSubscribers.length > 0 && (
          <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-purple-400">
                {selectedSubscribers.length} subscriber{selectedSubscribers.length !== 1 ? 's' : ''} selected
              </span>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleBulkAction('resubscribe')}
                  className="px-3 py-1 text-sm bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors"
                >
                  Resubscribe
                </button>
                <button
                  onClick={() => handleBulkAction('unsubscribe')}
                  className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors"
                >
                  Unsubscribe
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
                <button
                  onClick={() => setSelectedSubscribers([])}
                  className="px-3 py-1 text-sm text-gray-400 border border-gray-600 rounded hover:bg-gray-700 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Subscriber List/Cards */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
        </div>
      ) : paginatedSubscribers.length === 0 ? (
        <div className="text-center py-12 glass-effect rounded-xl">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">
            {subscribers.length === 0 ? 'No subscribers yet' : 'No subscribers match your filters'}
          </h3>
          <p className="text-gray-400 mb-6">
            {subscribers.length === 0 
              ? 'Add your first subscriber to get started'
              : 'Try adjusting your search or filter criteria'
            }
          </p>
          {subscribers.length === 0 && (
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setShowAddModal(true)}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Subscriber</span>
              </button>
              <span className="text-gray-500">or</span>
              <button
                onClick={() => setShowCrmImportModal(true)}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center space-x-2"
              >
                <Database className="w-4 h-4" />
                <span>Import from CRM</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {viewMode === 'list' && (
            <SubscriberListView
              subscribers={paginatedSubscribers}
              selectedSubscribers={selectedSubscribers}
              onSelectAll={handleSelectAll}
              onSelectSubscriber={handleSelectSubscriber}
              onEditSubscriber={setEditingSubscriber}
              getStatusColor={getStatusColor}
              getStatusIcon={getStatusIcon}
            />
          )}

          {viewMode === 'cards' && (
            <SubscriberCardsView
              subscribers={paginatedSubscribers}
              selectedSubscribers={selectedSubscribers}
              onSelectSubscriber={handleSelectSubscriber}
              onEditSubscriber={setEditingSubscriber}
              getStatusColor={getStatusColor}
              getStatusIcon={getStatusIcon}
            />
          )}

          {viewMode === 'analytics' && (
            <SubscriberAnalyticsView subscribers={filteredSubscribers} />
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-400">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredSubscribers.length)} of {filteredSubscribers.length} subscribers
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm border border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700 transition-colors text-gray-300"
              >
                Previous
              </button>
              
              <span className="text-sm text-gray-300">
                Page {currentPage} of {totalPages}
              </span>
              
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm border border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700 transition-colors text-gray-300"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Add/Edit Subscriber Modal */}
      <AddEditSubscriberModal
        isOpen={showAddModal || !!editingSubscriber}
        onClose={() => {
          setShowAddModal(false)
          setEditingSubscriber(null)
        }}
        subscriber={editingSubscriber}
        lists={lists}
        onSave={async (subscriberData) => {
          const dataWithAgency = { ...subscriberData, teamId, clientId }
          if (editingSubscriber) {
            await updateSubscriber(editingSubscriber.id, dataWithAgency)
          } else {
            await createSubscriber(dataWithAgency)
          }
          setShowAddModal(false)
          setEditingSubscriber(null)
        }}
      />

      {/* Import Modal */}
      <ImportSubscribersModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        lists={lists}
        onImport={async (importData) => {
          await importSubscribers(importData, teamId)
          setShowImportModal(false)
        }}
      />

      {/* CRM Import Modal */}
      <CRMImportModal
        isOpen={showCrmImportModal}
        onClose={() => setShowCrmImportModal(false)}
        onImportComplete={(imported) => {
          // Refresh subscribers after CRM import
          if (clientId) {
            loadSubscribers(effectiveAgencyId, clientId)
          }
          setShowCrmImportModal(false)
        }}
        showListSelector={true}
      />
    </div>
  )
}

// Sub-components would be defined here...
// I'll create the key ones:

interface SubscriberListViewProps {
  subscribers: EmailSubscriber[]
  selectedSubscribers: string[]
  onSelectAll: (checked: boolean) => void
  onSelectSubscriber: (id: string, checked: boolean) => void
  onEditSubscriber: (subscriber: EmailSubscriber) => void
  getStatusColor: (status: string) => string
  getStatusIcon: (status: string) => React.ReactNode
}

const SubscriberListView: React.FC<SubscriberListViewProps> = ({
  subscribers,
  selectedSubscribers,
  onSelectAll,
  onSelectSubscriber,
  onEditSubscriber,
  getStatusColor,
  getStatusIcon
}) => {
  const isAllSelected = subscribers.length > 0 && selectedSubscribers.length === subscribers.length

  return (
    <div className="glass-effect rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-800/50 border-b border-gray-600">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="rounded border-gray-600 bg-gray-800 text-purple-600 focus:ring-purple-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Subscriber
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Lists
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Added
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Last Activity
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700/50">
            {subscribers.map((subscriber) => (
              <motion.tr
                key={subscriber.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="hover:bg-gray-700/20 transition-colors"
              >
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedSubscribers.includes(subscriber.id)}
                    onChange={(e) => onSelectSubscriber(subscriber.id, e.target.checked)}
                    className="rounded border-gray-600 bg-gray-800 text-purple-600 focus:ring-purple-500"
                  />
                </td>
                
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-purple-600/20 rounded-full flex items-center justify-center">
                      <span className="text-purple-400 font-medium">
                        {subscriber.email.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-white">
                        {subscriber.firstName || subscriber.lastName 
                          ? `${subscriber.firstName || ''} ${subscriber.lastName || ''}`.trim()
                          : subscriber.email
                        }
                      </div>
                      <div className="text-sm text-gray-400">{subscriber.email}</div>
                    </div>
                  </div>
                </td>
                
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(subscriber.status)}`}>
                    {getStatusIcon(subscriber.status)}
                    {subscriber.status.charAt(0).toUpperCase() + subscriber.status.slice(1)}
                  </span>
                </td>
                
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-300">
                    {/* List count would come from joined data in real implementation */}
                    0 lists
                  </div>
                </td>
                
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-300">
                    {new Date(subscriber.createdAt).toLocaleDateString()}
                  </div>
                </td>
                
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-400">
                    {subscriber.lastEngagementAt 
                      ? new Date(subscriber.lastEngagementAt).toLocaleDateString()
                      : 'Never'
                    }
                  </div>
                </td>
                
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => onEditSubscriber(subscriber)}
                    className="text-purple-400 hover:text-purple-300"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Subscriber Cards View - Grid layout
const SubscriberCardsView: React.FC<{
  subscribers: any[];
  onEditSubscriber: (subscriber: any) => void;
}> = ({ subscribers, onEditSubscriber }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'unsubscribed': return 'bg-red-500';
      case 'bounced': return 'bg-orange-500';
      case 'pending': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  if (subscribers.length === 0) {
    return (
      <div className="glass-effect rounded-xl p-12 text-center">
        <Users className="w-16 h-16 text-purple-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">No Subscribers</h3>
        <p className="text-gray-400">Add subscribers to see them in grid view</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {subscribers.map((subscriber) => (
        <motion.div
          key={subscriber.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-effect rounded-xl p-4 border border-gray-700 hover:border-purple-500 transition-colors cursor-pointer"
          onClick={() => onEditSubscriber(subscriber)}
        >
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-medium">
                {subscriber.email.charAt(0).toUpperCase()}
              </div>
              <div className={`w-2 h-2 rounded-full ${getStatusColor(subscriber.status)}`} />
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onEditSubscriber(subscriber); }}
              className="text-gray-400 hover:text-purple-400"
            >
              <Edit className="w-4 h-4" />
            </button>
          </div>

          <div className="mb-2">
            <p className="text-white font-medium truncate">{subscriber.email}</p>
            {(subscriber.firstName || subscriber.lastName) && (
              <p className="text-sm text-gray-400 truncate">
                {subscriber.firstName} {subscriber.lastName}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1 mb-3">
            {subscriber.tags?.slice(0, 3).map((tag: string, i: number) => (
              <span key={i} className="px-2 py-0.5 text-xs bg-purple-500/20 text-purple-300 rounded">
                {tag}
              </span>
            ))}
            {subscriber.tags?.length > 3 && (
              <span className="px-2 py-0.5 text-xs bg-gray-700 text-gray-400 rounded">
                +{subscriber.tags.length - 3}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Opens: {subscriber.totalOpens || 0}</span>
            <span>Clicks: {subscriber.totalClicks || 0}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
};

// Subscriber Analytics View - Charts and metrics
const SubscriberAnalyticsView: React.FC<{
  subscribers: any[];
  stats: any;
}> = ({ subscribers, stats }) => {
  // Calculate analytics from subscriber data
  const statusDistribution = [
    { name: 'Active', value: stats.subscribed, color: '#22c55e' },
    { name: 'Unsubscribed', value: stats.unsubscribed, color: '#ef4444' },
    { name: 'Bounced', value: stats.bounced, color: '#f97316' },
    { name: 'Pending', value: stats.pending, color: '#eab308' }
  ].filter(item => item.value > 0);

  // Calculate source distribution
  const sourceMap = new Map<string, number>();
  subscribers.forEach(s => {
    const source = s.source || 'direct';
    sourceMap.set(source, (sourceMap.get(source) || 0) + 1);
  });
  const sourceDistribution = Array.from(sourceMap.entries()).map(([name, value]) => ({ name, value }));

  // Calculate engagement tiers
  const engagementTiers = {
    high: subscribers.filter(s => (s.engagement_score || 0) >= 70).length,
    medium: subscribers.filter(s => (s.engagement_score || 0) >= 30 && (s.engagement_score || 0) < 70).length,
    low: subscribers.filter(s => (s.engagement_score || 0) < 30).length
  };

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <Users className="w-4 h-4" />
            <span className="text-sm">Total Subscribers</span>
          </div>
          <p className="text-2xl font-bold text-white">{stats.total.toLocaleString()}</p>
        </div>
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <TrendingUp className="w-4 h-4" />
            <span className="text-sm">Growth (30d)</span>
          </div>
          <p className="text-2xl font-bold text-green-400">+{stats.growth}%</p>
        </div>
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <Activity className="w-4 h-4" />
            <span className="text-sm">Engagement</span>
          </div>
          <p className="text-2xl font-bold text-purple-400">{stats.engagement}%</p>
        </div>
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm">Active Rate</span>
          </div>
          <p className="text-2xl font-bold text-blue-400">
            {stats.total > 0 ? Math.round((stats.subscribed / stats.total) * 100) : 0}%
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="glass-effect rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Status Distribution</h3>
          <div className="space-y-3">
            {statusDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-gray-300 flex-1">{item.name}</span>
                <span className="text-white font-medium">{item.value.toLocaleString()}</span>
                <span className="text-gray-500 text-sm">
                  ({stats.total > 0 ? Math.round((item.value / stats.total) * 100) : 0}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Engagement Breakdown */}
        <div className="glass-effect rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Engagement Tiers</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-400">High Engagement (70%+)</span>
                <span className="text-green-400">{engagementTiers.high}</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full"
                  style={{ width: `${stats.total > 0 ? (engagementTiers.high / stats.total) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-400">Medium Engagement (30-70%)</span>
                <span className="text-yellow-400">{engagementTiers.medium}</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-yellow-500 rounded-full"
                  style={{ width: `${stats.total > 0 ? (engagementTiers.medium / stats.total) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-400">Low Engagement (&lt;30%)</span>
                <span className="text-red-400">{engagementTiers.low}</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-500 rounded-full"
                  style={{ width: `${stats.total > 0 ? (engagementTiers.low / stats.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Source Distribution */}
      {sourceDistribution.length > 0 && (
        <div className="glass-effect rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Acquisition Sources</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {sourceDistribution.map((source) => (
              <div key={source.name} className="bg-gray-800/50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-white">{source.value}</p>
                <p className="text-sm text-gray-400 capitalize">{source.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default SubscriberManager