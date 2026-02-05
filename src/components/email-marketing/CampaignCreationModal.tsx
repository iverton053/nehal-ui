import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Mail,
  Users,
  Calendar,
  Clock,
  Target,
  Palette,
  Eye,
  Send,
  Save,
  ChevronLeft,
  ChevronRight,
  Image,
  Type,
  Layout,
  Zap,
  Settings,
  Play,
  TestTube,
  Globe,
  AlertTriangle,
  Loader2,
  Plus
} from 'lucide-react'
import { useEmailMarketingStore } from '../../stores/emailMarketingStore'
import { emailMarketingService } from '../../services/emailMarketingService'
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore'
import EmailTemplateBuilder from './EmailTemplateBuilder'
import CampaignScheduler from './CampaignScheduler'
import ListSelector from './ListSelector'
import type { EmailCampaign, EmailTemplate, EmailList } from '../../types/emailMarketing'

interface CampaignCreationModalProps {
  isOpen: boolean
  onClose: () => void
  editingCampaign?: EmailCampaign | null
}

type CampaignStep = 'setup' | 'audience' | 'template' | 'schedule' | 'review'

interface CampaignData {
  name: string
  subject_line: string
  preheader_text: string
  from_name: string
  from_email: string
  reply_to_email: string
  gmail_account_id?: string
  campaign_type: 'newsletter' | 'promotional' | 'transactional' | 'automated'
  template_id?: string
  template_content?: string
  selected_lists: string[]
  segment_criteria?: any
  scheduled_at?: string
  send_immediately: boolean
  timezone: string
  tracking_settings: {
    open_tracking: boolean
    click_tracking: boolean
    utm_campaign: string
    utm_source: string
    utm_medium: string
  }
  a_b_test?: {
    enabled: boolean
    test_type: 'subject_line' | 'from_name' | 'content'
    variant_b_subject?: string
    variant_b_from_name?: string
    variant_b_content?: string
    test_percentage: number
    winner_criteria: 'open_rate' | 'click_rate'
    test_duration_hours: number
  }
}

const CampaignCreationModal: React.FC<CampaignCreationModalProps> = ({
  isOpen,
  onClose,
  editingCampaign
}) => {
  const {
    createCampaign,
    updateCampaign,
    templates,
    lists,
    fetchTemplates,
    fetchLists,
    isLoading,
    gmailAccounts,
    loadGmailAccounts,
    connectGmail
  } = useEmailMarketingStore()

  // Get client ID for multi-tenant support
  const { selectedClientId } = useComprehensiveClientStore()
  const clientId = selectedClientId || undefined

  const [currentStep, setCurrentStep] = useState<CampaignStep>('setup')

  // Gmail accounts loading state
  const [gmailLoading, setGmailLoading] = useState(true)
  const [selectedGmailAccountId, setSelectedGmailAccountId] = useState<string>('')

  const [campaignData, setCampaignData] = useState<CampaignData>({
    name: '',
    subject_line: '',
    preheader_text: '',
    from_name: '',
    from_email: '',
    reply_to_email: '',
    campaign_type: 'newsletter',
    selected_lists: [],
    send_immediately: true,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    tracking_settings: {
      open_tracking: true,
      click_tracking: true,
      utm_campaign: '',
      utm_source: 'email',
      utm_medium: 'newsletter'
    }
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Test email state
  const [showTestEmailModal, setShowTestEmailModal] = useState(false)
  const [testEmailAddress, setTestEmailAddress] = useState('')
  const [testEmailSending, setTestEmailSending] = useState(false)
  const [testEmailResult, setTestEmailResult] = useState<{ success: boolean; message: string } | null>(null)

  const steps: Array<{ key: CampaignStep; label: string; icon: any }> = [
    { key: 'setup', label: 'Campaign Setup', icon: Settings },
    { key: 'audience', label: 'Select Audience', icon: Users },
    { key: 'template', label: 'Design Email', icon: Palette },
    { key: 'schedule', label: 'Schedule', icon: Calendar },
    { key: 'review', label: 'Review & Send', icon: Send }
  ]

  // Fetch Gmail accounts on open
  useEffect(() => {
    const fetchGmailAccounts = async () => {
      if (!isOpen) return

      setGmailLoading(true)
      try {
        await loadGmailAccounts()
      } catch (err) {
        console.error('Error fetching Gmail accounts:', err)
      } finally {
        setGmailLoading(false)
      }
    }

    fetchGmailAccounts()
  }, [isOpen, loadGmailAccounts])

  // Update from_email when Gmail account is selected
  useEffect(() => {
    if (selectedGmailAccountId) {
      const selectedAccount = gmailAccounts.find(acc => acc.id === selectedGmailAccountId)
      if (selectedAccount) {
        setCampaignData(prev => ({
          ...prev,
          from_email: selectedAccount.email,
          gmail_account_id: selectedGmailAccountId,
          // Set from_name from display name if not already set
          from_name: prev.from_name || selectedAccount.displayName || ''
        }))
      }
    }
  }, [selectedGmailAccountId, gmailAccounts])

  useEffect(() => {
    if (isOpen) {
      fetchTemplates()
      fetchLists()

      if (editingCampaign) {
        // Try to find matching Gmail account by email
        const matchingAccount = gmailAccounts.find(acc => acc.email === editingCampaign.from_email)
        if (matchingAccount) {
          setSelectedGmailAccountId(matchingAccount.id)
        } else if ((editingCampaign as any).gmail_account_id) {
          setSelectedGmailAccountId((editingCampaign as any).gmail_account_id)
        }

        setCampaignData({
          name: editingCampaign.name,
          subject_line: editingCampaign.subject_line,
          preheader_text: editingCampaign.preheader_text || '',
          from_name: editingCampaign.from_name,
          from_email: editingCampaign.from_email,
          reply_to_email: editingCampaign.reply_to_email || editingCampaign.from_email,
          gmail_account_id: (editingCampaign as any).gmail_account_id,
          campaign_type: editingCampaign.campaign_type,
          template_id: editingCampaign.template_id || undefined,
          template_content: editingCampaign.template_content || undefined,
          selected_lists: editingCampaign.selected_lists || [],
          scheduled_at: editingCampaign.scheduled_at || undefined,
          send_immediately: !editingCampaign.scheduled_at,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          tracking_settings: editingCampaign.tracking_settings || {
            open_tracking: true,
            click_tracking: true,
            utm_campaign: editingCampaign.name.toLowerCase().replace(/\s+/g, '-'),
            utm_source: 'email',
            utm_medium: 'newsletter'
          }
        })
      }
    }
  }, [isOpen, editingCampaign, fetchTemplates, fetchLists, gmailAccounts])

  const validateStep = (step: CampaignStep): boolean => {
    const newErrors: Record<string, string> = {}

    switch (step) {
      case 'setup':
        if (!selectedGmailAccountId) {
          newErrors.gmail_account = 'Please select a Gmail account to send from'
        }
        if (!campaignData.name.trim()) newErrors.name = 'Campaign name is required'
        if (!campaignData.subject_line.trim()) newErrors.subject_line = 'Subject line is required'
        if (!campaignData.from_name.trim()) newErrors.from_name = 'From name is required'
        break

      case 'audience':
        if (campaignData.selected_lists.length === 0) {
          newErrors.audience = 'Please select at least one email list'
        }
        break

      case 'template':
        if (!campaignData.template_id && !campaignData.template_content) {
          newErrors.template = 'Please select a template or create custom content'
        }
        break
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      const stepIndex = steps.findIndex(s => s.key === currentStep)
      if (stepIndex < steps.length - 1) {
        setCurrentStep(steps[stepIndex + 1].key)
      }
    }
  }

  const prevStep = () => {
    const stepIndex = steps.findIndex(s => s.key === currentStep)
    if (stepIndex > 0) {
      setCurrentStep(steps[stepIndex - 1].key)
    }
  }

  const handleSaveDraft = async () => {
    if (!validateStep('setup')) return

    setIsSaving(true)
    try {
      const campaignPayload = {
        ...campaignData,
        status: 'draft' as const,
        scheduled_at: null
      }

      if (editingCampaign) {
        await updateCampaign(editingCampaign.id, campaignPayload)
      } else {
        await createCampaign(campaignPayload)
      }
      onClose()
    } catch (error) {
      console.error('Failed to save draft:', error)
    } finally {
      setIsSaving(false)
    }
  }

  // Handler for sending test email
  const handleSendTestEmail = async () => {
    if (!testEmailAddress.trim()) {
      setTestEmailResult({ success: false, message: 'Please enter an email address' })
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(testEmailAddress.trim())) {
      setTestEmailResult({ success: false, message: 'Please enter a valid email address' })
      return
    }

    // Need a campaign ID to send test - must be saved as draft first
    if (!editingCampaign?.id) {
      setTestEmailResult({ success: false, message: 'Please save the campaign as a draft first before sending test emails' })
      return
    }

    setTestEmailSending(true)
    setTestEmailResult(null)

    try {
      const response = await emailMarketingService.sendTestEmail(
        editingCampaign.id,
        [testEmailAddress.trim()]
      )

      if (response.success && response.data) {
        if (response.data.sent > 0) {
          setTestEmailResult({ success: true, message: `Test email sent to ${testEmailAddress}` })
          setTestEmailAddress('')
        } else {
          const failedResult = response.data.results.find(r => !r.success)
          setTestEmailResult({ success: false, message: failedResult?.error || 'Failed to send test email' })
        }
      } else {
        setTestEmailResult({ success: false, message: response.error || 'Failed to send test email' })
      }
    } catch (error) {
      console.error('Test email error:', error)
      setTestEmailResult({ success: false, message: 'An error occurred while sending test email' })
    } finally {
      setTestEmailSending(false)
    }
  }

  const handleSchedule = async () => {
    if (!validateAllSteps()) return

    setIsSaving(true)
    try {
      const campaignPayload = {
        ...campaignData,
        status: campaignData.send_immediately ? 'sending' as const : 'scheduled' as const
      }

      if (editingCampaign) {
        await updateCampaign(editingCampaign.id, campaignPayload)
      } else {
        await createCampaign(campaignPayload)
      }
      onClose()
    } catch (error) {
      console.error('Failed to schedule campaign:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const validateAllSteps = (): boolean => {
    return steps.every(step => validateStep(step.key))
  }

  const handleClose = () => {
    setCampaignData({
      name: '',
      subject_line: '',
      preheader_text: '',
      from_name: '',
      from_email: '',
      reply_to_email: '',
      gmail_account_id: undefined,
      campaign_type: 'newsletter',
      selected_lists: [],
      send_immediately: true,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      tracking_settings: {
        open_tracking: true,
        click_tracking: true,
        utm_campaign: '',
        utm_source: 'email',
        utm_medium: 'newsletter'
      }
    })
    setSelectedGmailAccountId('')
    setCurrentStep('setup')
    setErrors({})
    onClose()
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          style={{ zIndex: 999999 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose()
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-gray-900 rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col border border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex-shrink-0 flex items-center justify-between p-5 border-b border-gray-700">
              <div className="flex items-center space-x-3">
                <Mail className="w-6 h-6 text-purple-400" />
                <h2 className="text-xl font-bold text-white">
                  {editingCampaign ? 'Edit Campaign' : 'Create New Campaign'}
                </h2>
              </div>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-gray-800/50 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Step Indicator */}
            <div className="flex-shrink-0 px-5 py-3 bg-gray-800/50 border-b border-gray-700">
              <div className="flex items-center justify-between">
                {steps.map((step, index) => {
                  const Icon = step.icon
                  const isActive = step.key === currentStep
                  const isCompleted = steps.findIndex(s => s.key === currentStep) > index

                  return (
                    <div key={step.key} className="flex items-center">
                      <button
                        onClick={() => {
                          // Allow clicking to navigate to completed steps
                          if (isCompleted || isActive) {
                            setCurrentStep(step.key)
                          }
                        }}
                        className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg transition-colors ${
                          isActive
                            ? 'bg-purple-600 text-white'
                            : isCompleted
                            ? 'bg-green-600/80 text-white cursor-pointer hover:bg-green-600'
                            : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-xs font-medium hidden md:inline">{step.label}</span>
                      </button>
                      {index < steps.length - 1 && (
                        <ChevronRight className="w-4 h-4 text-gray-500 mx-1" />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {/* Campaign Setup Step */}
              {currentStep === 'setup' && (
                <div className="p-6 space-y-5">
                {/* Gmail Account Selection */}
                {gmailLoading ? (
                  <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-4 flex items-center gap-3">
                    <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                    <span className="text-gray-300">Loading connected Gmail accounts...</span>
                  </div>
                ) : gmailAccounts.length === 0 ? (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h3 className="font-medium text-amber-400">No Gmail Accounts Connected</h3>
                        <p className="text-sm text-gray-400 mt-1">
                          You need to connect a Gmail account before you can send email campaigns.
                          Go to the "Settings" tab to connect your Gmail account.
                        </p>
                        <button
                          onClick={() => {
                            handleClose()
                            // Navigate to settings tab - parent component should handle this
                          }}
                          className="mt-3 text-sm text-blue-400 hover:text-blue-300 font-medium"
                        >
                          Go to Settings →
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-4">
                    <label className="block text-sm font-medium text-gray-300 mb-3">
                      Send From Gmail Account *
                    </label>
                    <div className="space-y-2">
                      {gmailAccounts.filter(acc => acc.isConnected).map((account) => (
                        <label
                          key={account.id}
                          className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                            selectedGmailAccountId === account.id
                              ? 'bg-purple-500/20 border-purple-500'
                              : 'bg-gray-800 border-gray-600 hover:border-gray-500'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="gmail_account"
                              value={account.id}
                              checked={selectedGmailAccountId === account.id}
                              onChange={(e) => setSelectedGmailAccountId(e.target.value)}
                              className="w-4 h-4 text-purple-500 border-gray-600 focus:ring-purple-500"
                            />
                            <div>
                              <p className="text-white font-medium">{account.email}</p>
                              {account.displayName && (
                                <p className="text-sm text-gray-400">{account.displayName}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-400">
                              {account.remainingCapacity} / {account.dailyLimit} remaining today
                            </p>
                            {account.remainingCapacity === 0 && (
                              <p className="text-xs text-amber-400">Daily limit reached</p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                    {errors.gmail_account && (
                      <p className="text-red-400 text-sm mt-2">{errors.gmail_account}</p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Campaign Name *
                    </label>
                    <input
                      type="text"
                      value={campaignData.name}
                      onChange={(e) => setCampaignData(prev => ({ ...prev, name: e.target.value }))}
                      className={`w-full px-3 py-2 bg-gray-800 text-white border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 ${
                        errors.name ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="Enter campaign name"
                      disabled={gmailAccounts.length === 0}
                    />
                    {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Campaign Type
                    </label>
                    <select
                      value={campaignData.campaign_type}
                      onChange={(e) => setCampaignData(prev => ({
                        ...prev,
                        campaign_type: e.target.value as CampaignData['campaign_type']
                      }))}
                      className="w-full px-3 py-2 bg-gray-800 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      disabled={gmailAccounts.length === 0}
                    >
                      <option value="newsletter">Newsletter</option>
                      <option value="promotional">Promotional</option>
                      <option value="transactional">Transactional</option>
                      <option value="automated">Automated</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Subject Line *
                  </label>
                  <input
                    type="text"
                    value={campaignData.subject_line}
                    onChange={(e) => setCampaignData(prev => ({ ...prev, subject_line: e.target.value }))}
                    className={`w-full px-3 py-2 bg-gray-800 text-white border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 ${
                      errors.subject_line ? 'border-red-500' : 'border-gray-600'
                    }`}
                    placeholder="Enter email subject line"
                    disabled={gmailAccounts.length === 0}
                  />
                  {errors.subject_line && <p className="text-red-600 text-sm mt-1">{errors.subject_line}</p>}
                  <p className="text-gray-400 text-sm mt-1">
                    Keep it under 50 characters for better mobile display
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Preheader Text
                  </label>
                  <input
                    type="text"
                    value={campaignData.preheader_text}
                    onChange={(e) => setCampaignData(prev => ({ ...prev, preheader_text: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-800 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Preview text that appears after the subject line"
                    disabled={gmailAccounts.length === 0}
                  />
                  <p className="text-gray-400 text-sm mt-1">
                    This text appears in the inbox preview. Recommended: 90-120 characters
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      From Name *
                    </label>
                    <input
                      type="text"
                      value={campaignData.from_name}
                      onChange={(e) => setCampaignData(prev => ({ ...prev, from_name: e.target.value }))}
                      className={`w-full px-3 py-2 bg-gray-800 text-white border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 ${
                        errors.from_name ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="Your Name or Company"
                      disabled={gmailAccounts.length === 0}
                    />
                    {errors.from_name && <p className="text-red-600 text-sm mt-1">{errors.from_name}</p>}
                    <p className="text-gray-400 text-sm mt-1">
                      This name appears as the sender in recipients' inbox
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Reply-To Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={campaignData.reply_to_email}
                      onChange={(e) => setCampaignData(prev => ({ ...prev, reply_to_email: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-800 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      placeholder="replies@example.com"
                      disabled={gmailAccounts.length === 0}
                    />
                    <p className="text-gray-400 text-sm mt-1">
                      Leave blank to use the Gmail account for replies
                    </p>
                  </div>
                </div>

                {/* Tracking Settings */}
                <div className="bg-gray-700/50 p-4 rounded-lg">
                  <h3 className="text-lg font-medium text-white mb-4 flex items-center">
                    <Target className="w-5 h-5 mr-2" />
                    Tracking Settings
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={campaignData.tracking_settings.open_tracking}
                        onChange={(e) => setCampaignData(prev => ({
                          ...prev,
                          tracking_settings: {
                            ...prev.tracking_settings,
                            open_tracking: e.target.checked
                          }
                        }))}
                        className="rounded border-gray-600 text-purple-400 focus:ring-purple-500"
                      />
                      <span className="text-sm font-medium text-gray-300">Track Email Opens</span>
                    </label>

                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={campaignData.tracking_settings.click_tracking}
                        onChange={(e) => setCampaignData(prev => ({
                          ...prev,
                          tracking_settings: {
                            ...prev.tracking_settings,
                            click_tracking: e.target.checked
                          }
                        }))}
                        className="rounded border-gray-600 text-purple-400 focus:ring-purple-500"
                      />
                      <span className="text-sm font-medium text-gray-300">Track Link Clicks</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        UTM Campaign
                      </label>
                      <input
                        type="text"
                        value={campaignData.tracking_settings.utm_campaign}
                        onChange={(e) => setCampaignData(prev => ({
                          ...prev,
                          tracking_settings: {
                            ...prev.tracking_settings,
                            utm_campaign: e.target.value
                          }
                        }))}
                        className="w-full px-3 py-2 bg-gray-800 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="campaign-name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        UTM Source
                      </label>
                      <input
                        type="text"
                        value={campaignData.tracking_settings.utm_source}
                        onChange={(e) => setCampaignData(prev => ({
                          ...prev,
                          tracking_settings: {
                            ...prev.tracking_settings,
                            utm_source: e.target.value
                          }
                        }))}
                        className="w-full px-3 py-2 bg-gray-800 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="email"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        UTM Medium
                      </label>
                      <input
                        type="text"
                        value={campaignData.tracking_settings.utm_medium}
                        onChange={(e) => setCampaignData(prev => ({
                          ...prev,
                          tracking_settings: {
                            ...prev.tracking_settings,
                            utm_medium: e.target.value
                          }
                        }))}
                        className="w-full px-3 py-2 bg-gray-800 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="newsletter"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Audience Selection Step */}
            {currentStep === 'audience' && (
              <div className="p-6">
                <ListSelector
                  selectedLists={campaignData.selected_lists}
                  onSelectionChange={(selectedLists) => 
                    setCampaignData(prev => ({ ...prev, selected_lists: selectedLists }))
                  }
                  error={errors.audience}
                />
              </div>
            )}

            {/* Template Design Step */}
            {currentStep === 'template' && (
              <div className="p-6">
                <EmailTemplateBuilder
                  templateId={campaignData.template_id}
                  content={campaignData.template_content}
                  onTemplateSelect={(templateId) => 
                    setCampaignData(prev => ({ ...prev, template_id: templateId }))
                  }
                  onContentChange={(content) => 
                    setCampaignData(prev => ({ ...prev, template_content: content }))
                  }
                  error={errors.template}
                />
              </div>
            )}

            {/* Schedule Step */}
            {currentStep === 'schedule' && (
              <div className="p-6">
                <CampaignScheduler
                  sendImmediately={campaignData.send_immediately}
                  scheduledAt={campaignData.scheduled_at}
                  timezone={campaignData.timezone}
                  onScheduleChange={(sendImmediately, scheduledAt, timezone) =>
                    setCampaignData(prev => ({
                      ...prev,
                      send_immediately: sendImmediately,
                      scheduled_at: scheduledAt,
                      timezone: timezone
                    }))
                  }
                />
              </div>
            )}

            {/* Review Step */}
            {currentStep === 'review' && (
              <div className="p-6 space-y-6">
                <div className="bg-gray-700/50 p-4 rounded-lg">
                  <h3 className="text-lg font-medium text-white mb-4">Campaign Summary</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-300">Campaign Name</p>
                      <p className="text-white">{campaignData.name}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-300">Type</p>
                      <p className="text-white capitalize">{campaignData.campaign_type}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-300">Subject Line</p>
                      <p className="text-white">{campaignData.subject_line}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-300">From</p>
                      <p className="text-white">{campaignData.from_name} &lt;{campaignData.from_email}&gt;</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-300">Recipients</p>
                      <p className="text-white">{campaignData.selected_lists.length} lists selected</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-300">Schedule</p>
                      <p className="text-white">
                        {campaignData.send_immediately 
                          ? 'Send immediately' 
                          : `Scheduled for ${new Date(campaignData.scheduled_at!).toLocaleString()}`
                        }
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center space-x-4">
                  <button
                    onClick={() => setIsPreviewOpen(true)}
                    className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Preview Email</span>
                  </button>

                  <button
                    onClick={() => setShowTestEmailModal(true)}
                    disabled={!editingCampaign?.id}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    title={!editingCampaign?.id ? 'Save as draft first to send test emails' : ''}
                  >
                    <TestTube className="w-4 h-4" />
                    <span>Send Test Email</span>
                  </button>
                </div>
              </div>
            )}
            </div>

            {/* Test Email Modal */}
            <AnimatePresence>
              {showTestEmailModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
                  onClick={() => setShowTestEmailModal(false)}
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-xl border border-gray-700"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <TestTube className="w-5 h-5 text-blue-400" />
                        <span>Send Test Email</span>
                      </h3>
                      <button
                        onClick={() => setShowTestEmailModal(false)}
                        className="p-1 hover:bg-gray-700 rounded-lg transition-colors"
                      >
                        <X className="w-5 h-5 text-gray-400" />
                      </button>
                    </div>

                    <p className="text-gray-400 text-sm mb-4">
                      Send a test email to verify how your campaign looks before sending to your audience.
                    </p>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={testEmailAddress}
                          onChange={(e) => setTestEmailAddress(e.target.value)}
                          placeholder="Enter email address"
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      {testEmailResult && (
                        <div className={`p-3 rounded-lg ${testEmailResult.success ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
                          {testEmailResult.message}
                        </div>
                      )}

                      <div className="flex items-center justify-end space-x-3 pt-2">
                        <button
                          onClick={() => setShowTestEmailModal(false)}
                          className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSendTestEmail}
                          disabled={testEmailSending || !testEmailAddress.trim()}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {testEmailSending ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Sending...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4" />
                              <span>Send Test</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer */}
            <div className="flex-shrink-0 flex items-center justify-between p-4 bg-gray-800/50 border-t border-gray-700">
              <div className="flex items-center space-x-3">
                {currentStep !== 'setup' && (
                  <button
                    onClick={prevStep}
                    className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>
                )}

                <button
                  onClick={handleSaveDraft}
                  disabled={isSaving || isLoading || gmailAccounts.length === 0 || !selectedGmailAccountId}
                  className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
                </button>
              </div>

              <div className="flex items-center space-x-3">
                {currentStep === 'review' ? (
                  <button
                    onClick={handleSchedule}
                    disabled={isSaving || isLoading || gmailAccounts.length === 0 || !selectedGmailAccountId}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {campaignData.send_immediately ? <Send className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
                    <span>
                      {isSaving
                        ? 'Processing...'
                        : campaignData.send_immediately
                        ? 'Send Now'
                        : 'Schedule Campaign'
                      }
                    </span>
                  </button>
                ) : (
                  <button
                    onClick={nextStep}
                    disabled={gmailAccounts.length === 0 || !selectedGmailAccountId}
                    className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Continue</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}

export default CampaignCreationModal