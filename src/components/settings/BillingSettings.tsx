import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '../Icon';
import { useAgencyStore } from '../../stores/agencyStore';
import { getAuthToken } from '../../utils/authStorage';

// Types
interface PlanDetails {
  id: string;
  name: string;
  price: number;
  billingCycle: 'monthly' | 'yearly';
  features: string[];
  limits: {
    teamMembers: number | 'unlimited';
    clients: number | 'unlimited';
    contacts: number | 'unlimited';
    storage: number; // GB
    aiCredits: number | 'unlimited';
    emails: number | 'unlimited';
  };
}

interface PaymentHistory {
  id: string;
  date: string;
  amount: number;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  invoiceUrl?: string;
  description: string;
  paymentMethod: string;
}

interface UsageSummary {
  resource: string;
  used: number;
  limit: number | 'unlimited';
  percentage: number;
}

// API Service with proper auth and graceful fallbacks
const billingApiService = {
  async getPlans(): Promise<{ success: boolean; data?: PlanDetails[]; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/usage/plans', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
      });
      if (!response.ok) {
        // Return default plans if endpoint not available
        return { success: false, error: 'Plans endpoint not available' };
      }
      const result = await response.json();
      if (result.success && result.data) {
        // Transform API plan data to PlanDetails format
        return {
          success: true,
          data: result.data.map((plan: any) => ({
            id: plan.id,
            name: plan.name,
            price: plan.pricing?.monthly || plan.monthlyPrice || 0,
            billingCycle: 'monthly' as const,
            features: plan.features || [],
            limits: {
              teamMembers: plan.limits?.teamMembers ?? 5,
              clients: plan.limits?.clients ?? 5,
              contacts: plan.limits?.contacts ?? 0,
              storage: plan.limits?.storageGB ?? plan.limits?.storage ?? 2,
              aiCredits: plan.limits?.aiCreditsPerMonth ?? plan.limits?.aiCredits ?? 50,
              emails: plan.limits?.emailsPerMonth ?? plan.limits?.emails ?? 1000,
            },
          })),
        };
      }
      return { success: false, error: 'Failed to parse plans data' };
    } catch (error) {
      console.error('Failed to fetch plans:', error);
      return { success: false, error: 'Failed to fetch plans' };
    }
  },

  async getUsageSummary(): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/usage/summary', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
      });
      if (!response.ok) {
        return { success: false, error: 'Usage summary not available' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch usage summary:', error);
      return { success: false, error: 'Failed to fetch usage data' };
    }
  },

  async getSubscription(): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/subscriptions/stats', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
      });
      if (!response.ok) {
        return { success: false, error: 'Subscription data not available' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch subscription:', error);
      return { success: false, error: 'Failed to fetch subscription' };
    }
  },

  async getPaymentHistory(): Promise<{ success: boolean; data?: PaymentHistory[]; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/invoices?limit=10', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
      });
      if (!response.ok) {
        return { success: true, data: [] }; // Return empty array if not available
      }
      const result = await response.json();
      if (result.success && result.data) {
        // Transform invoice data to payment history format
        return {
          success: true,
          data: result.data.map((inv: any) => ({
            id: inv._id || inv.id,
            date: inv.issue_date || inv.created_at,
            amount: inv.total_amount,
            status: inv.status === 'paid' ? 'paid' : inv.status === 'overdue' ? 'failed' : 'pending',
            invoiceUrl: inv.pdf_url,
            description: `Invoice ${inv.invoice_number}`,
            paymentMethod: inv.payment_method || 'Not specified',
          })),
        };
      }
      return result;
    } catch (error) {
      console.error('Failed to fetch payment history:', error);
      return { success: true, data: [] };
    }
  },

  async createCheckoutSession(planId: string, billingCycle: string): Promise<{ success: boolean; data?: { checkout_url: string }; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/billing/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({
          plan: planId,
          billing_cycle: billingCycle,
          success_url: `${window.location.origin}/settings?tab=billing&status=success`,
          cancel_url: `${window.location.origin}/settings?tab=billing&status=cancelled`,
        }),
      });
      if (!response.ok) {
        return { success: false, error: 'Checkout not available. Contact support.' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to create checkout session:', error);
      return { success: false, error: 'Failed to initiate checkout' };
    }
  },

  async cancelSubscription(subscriptionId: string, reason?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/billing/cancel-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({
          subscription_id: subscriptionId,
          cancel_at_period_end: true,
          reason,
        }),
      });
      if (!response.ok) {
        return { success: false, error: 'Cancellation not available. Contact support.' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      return { success: false, error: 'Failed to cancel subscription' };
    }
  },

  async createPortalSession(): Promise<{ success: boolean; data?: { portal_url: string }; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/billing/create-portal-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({
          return_url: `${window.location.origin}/settings?tab=billing`,
        }),
      });
      if (!response.ok) {
        return { success: false, error: 'Payment portal not available. Contact support.' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to create portal session:', error);
      return { success: false, error: 'Failed to open payment portal' };
    }
  },

  async updateBillingAddress(billingInfo: BillingInfo): Promise<{ success: boolean; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/settings/billing-address', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify(billingInfo),
      });
      if (!response.ok) {
        const data = await response.json();
        return { success: false, error: data.error || 'Failed to update billing address' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to update billing address:', error);
      return { success: false, error: 'Failed to update billing address' };
    }
  },

};

// Default plan data - Used as fallback if API fails (Synced with backend planConfig.ts)
const DEFAULT_PLANS: PlanDetails[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 4999,
    billingCycle: 'monthly',
    features: [
      'Dashboard & Analytics',
      'File Manager (2 GB)',
      'Content Calendar',
      'Basic Email Marketing (1K/mo)',
      'Social Media Scheduling',
      'Project Management',
      '50 AI Credits (Trial)',
      'Email Support',
    ],
    limits: {
      teamMembers: 5,
      clients: 5,
      contacts: 0,
      storage: 2,
      aiCredits: 50,
      emails: 1000,
    },
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 11999,
    billingCycle: 'monthly',
    features: [
      'Everything in Starter',
      'CRM & Lead Management (5K contacts)',
      'AI Content Generation (500 credits)',
      'Predictive Analytics',
      'Workflow Builder (3 workflows)',
      'Advanced Email Marketing (15K/mo)',
      'Social Listening',
      'Slack Integration',
      'Chat Support',
    ],
    limits: {
      teamMembers: 15,
      clients: 25,
      contacts: 5000,
      storage: 25,
      aiCredits: 500,
      emails: 15000,
    },
  },
  {
    id: 'agency_pro',
    name: 'Agency Pro',
    price: 18999,
    billingCycle: 'monthly',
    features: [
      'Everything in Growth',
      'Client Portals',
      'White-Label Reports',
      'Financial Management',
      'Landing Page Builder (20 pages)',
      'n8n Integration (30 workflows)',
      'AI Image Generation (50/mo)',
      'Ad Campaign Manager',
      'API Access (Read-Only)',
      'Priority Support',
      '1,000 AI Credits',
    ],
    limits: {
      teamMembers: 40,
      clients: 60,
      contacts: 'unlimited',
      storage: 100,
      aiCredits: 1000,
      emails: 50000,
    },
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 29999,
    billingCycle: 'monthly',
    features: [
      'Everything in Agency Pro',
      'Unlimited Clients & Contacts',
      'Full API Access (Read/Write)',
      'SSO/SAML Integration',
      'Custom n8n Workflows (Unlimited)',
      'Dedicated Account Manager',
      'SLA Guarantees',
      'Platform White-Label',
      'Competitor Monitoring',
      '2,000 AI Credits (Fair Use)',
    ],
    limits: {
      teamMembers: 'unlimited',
      clients: 'unlimited',
      contacts: 'unlimited',
      storage: 'unlimited',
      aiCredits: 2000,
      emails: 100000,
    },
  },
];

interface BillingInfo {
  companyName: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  gstin: string;
}

interface PaymentMethod {
  type: 'card' | 'upi';
  last4?: string;
  brand?: string;
  expMonth?: number;
  expYear?: number;
  upiId?: string;
}

const BillingSettings: React.FC = () => {
  const { user } = useAgencyStore();
  const [plans, setPlans] = useState<PlanDetails[]>(DEFAULT_PLANS);
  const [currentPlan, setCurrentPlan] = useState<PlanDetails>(DEFAULT_PLANS[1]); // Default to Growth
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistory[]>([]);
  const [usageSummary, setUsageSummary] = useState<UsageSummary[]>([]);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanDetails | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
  const [showBillingAddressModal, setShowBillingAddressModal] = useState(false);
  const [paymentModalType, setPaymentModalType] = useState<'card' | 'upi'>('card');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [renewalDate, setRenewalDate] = useState<string | null>(null);
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null);

  // Billing info state (loaded from API)
  const [billingInfo, setBillingInfo] = useState<BillingInfo>({
    companyName: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    gstin: '',
  });

  // Payment method state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);

  // Fetch billing data from API
  const fetchBillingData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch plans from API first
      const plansResult = await billingApiService.getPlans();
      let availablePlans = plans; // Use current state as fallback
      if (plansResult.success && plansResult.data && plansResult.data.length > 0) {
        setPlans(plansResult.data);
        availablePlans = plansResult.data;
      }

      // Fetch usage data
      const usageResult = await billingApiService.getUsageSummary();
      if (usageResult.success && usageResult.data) {
        const usage = usageResult.data;
        setUsageSummary([
          {
            resource: 'Team Members',
            used: usage.teamMembers?.used || 0,
            limit: usage.teamMembers?.limit || currentPlan.limits.teamMembers,
            percentage: usage.teamMembers?.percentage || 0
          },
          {
            resource: 'Clients',
            used: usage.clients?.used || 0,
            limit: usage.clients?.limit || currentPlan.limits.clients,
            percentage: usage.clients?.percentage || 0
          },
          {
            resource: 'Contacts',
            used: usage.contacts?.used || 0,
            limit: usage.contacts?.limit || currentPlan.limits.contacts,
            percentage: usage.contacts?.percentage || 0
          },
          {
            resource: 'Storage',
            used: usage.storage?.usedGB || 0,
            limit: usage.storage?.limitGB || currentPlan.limits.storage,
            percentage: usage.storage?.percentage || 0
          },
          {
            resource: 'AI Credits',
            used: usage.aiCredits?.used || 0,
            limit: usage.aiCredits?.limit || currentPlan.limits.aiCredits,
            percentage: usage.aiCredits?.percentage || 0
          },
          {
            resource: 'Emails Sent',
            used: usage.emails?.sent || 0,
            limit: usage.emails?.limit || currentPlan.limits.emails,
            percentage: usage.emails?.percentage || 0
          },
        ]);

        // Set current plan based on user's subscription
        // Backend returns planId and planName, so check both
        const userPlanId = usage.planId || usage.plan;
        if (userPlanId) {
          const userPlan = availablePlans.find(p => p.id === userPlanId || p.name.toLowerCase() === userPlanId.toLowerCase());
          if (userPlan) {
            setCurrentPlan(userPlan);
          }
        }
      }

      // Fetch payment history
      const historyResult = await billingApiService.getPaymentHistory();
      if (historyResult.success && historyResult.data) {
        setPaymentHistory(historyResult.data);
      }

      // Fetch subscription info for renewal date
      const subscriptionResult = await billingApiService.getSubscription();
      if (subscriptionResult.success && subscriptionResult.data) {
        const subscription = subscriptionResult.data;
        // Store subscription ID for cancellation
        if (subscription.id || subscription._id) {
          setSubscriptionId(subscription.id || subscription._id);
        }
        if (subscription.currentPeriodEnd) {
          setRenewalDate(new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }));
        }
        // Set payment method from subscription if available
        if (subscription.paymentMethod) {
          setPaymentMethod({
            type: subscription.paymentMethod.type || 'card',
            last4: subscription.paymentMethod.last4,
            brand: subscription.paymentMethod.brand,
            expMonth: subscription.paymentMethod.expMonth,
            expYear: subscription.paymentMethod.expYear,
          });
        }
        // Set billing info if available
        if (subscription.billingDetails) {
          setBillingInfo({
            companyName: subscription.billingDetails.name || '',
            address: subscription.billingDetails.address?.line1 || '',
            city: subscription.billingDetails.address?.city || '',
            state: subscription.billingDetails.address?.state || '',
            postalCode: subscription.billingDetails.address?.postalCode || '',
            country: subscription.billingDetails.address?.country || 'India',
            gstin: subscription.billingDetails.taxId || '',
          });
        }
      }
    } catch (err) {
      console.error('Error fetching billing data:', err);
      setError('Failed to load billing information. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPlan.limits]);

  useEffect(() => {
    fetchBillingData();
  }, [fetchBillingData]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatNumber = (num: number | 'unlimited') => {
    if (num === 'unlimited') return 'Unlimited';
    return new Intl.NumberFormat('en-IN').format(num);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'text-green-400 bg-green-500/20';
      case 'pending':
        return 'text-yellow-400 bg-yellow-500/20';
      case 'failed':
        return 'text-red-400 bg-red-500/20';
      case 'refunded':
        return 'text-blue-400 bg-blue-500/20';
      default:
        return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-purple-500';
  };

  const handleUpgrade = (plan: PlanDetails) => {
    setSelectedPlan(plan);
    setShowUpgradeModal(true);
  };

  const confirmUpgrade = async () => {
    if (!selectedPlan) return;

    setIsProcessing(true);
    try {
      const result = await billingApiService.createCheckoutSession(selectedPlan.id, 'monthly');

      if (result.success && result.data?.checkout_url) {
        // Redirect to Stripe checkout
        window.location.href = result.data.checkout_url;
      } else {
        setError(result.error || 'Failed to initiate checkout. Please try again.');
        setShowUpgradeModal(false);
      }
    } catch (err) {
      console.error('Upgrade error:', err);
      setError('Failed to process upgrade. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManagePayment = async () => {
    setIsProcessing(true);
    try {
      const result = await billingApiService.createPortalSession();

      if (result.success && result.data?.portal_url) {
        window.location.href = result.data.portal_url;
      } else {
        setError(result.error || 'Failed to open payment portal. Please try again.');
      }
    } catch (err) {
      console.error('Portal error:', err);
      setError('Failed to open payment portal. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscriptionId) {
      setError('No active subscription found to cancel.');
      return;
    }

    setIsProcessing(true);
    try {
      const result = await billingApiService.cancelSubscription(subscriptionId, cancelReason);

      if (result.success) {
        setShowCancelModal(false);
        setCancelReason('');
        // Refresh billing data
        await fetchBillingData();
      } else {
        setError(result.error || 'Failed to cancel subscription. Please try again.');
      }
    } catch (err) {
      console.error('Cancel error:', err);
      setError('Failed to cancel subscription. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handler for viewing all invoices - redirects to portal
  const handleViewAllInvoices = async () => {
    setIsProcessing(true);
    try {
      const result = await billingApiService.createPortalSession();
      if (result.success && result.data?.portal_url) {
        window.location.href = result.data.portal_url;
      } else {
        setError(result.error || 'Failed to open invoices portal. Please try again.');
      }
    } catch (err) {
      console.error('View invoices error:', err);
      setError('Failed to open invoices. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handler for changing payment method
  const handleChangePaymentMethod = async () => {
    setIsProcessing(true);
    try {
      const result = await billingApiService.createPortalSession();
      if (result.success && result.data?.portal_url) {
        window.location.href = result.data.portal_url;
      } else {
        setError(result.error || 'Failed to open payment portal. Please try again.');
      }
    } catch (err) {
      console.error('Change payment error:', err);
      setError('Failed to open payment portal. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handler for adding payment method
  const handleAddPaymentMethod = (type: 'card' | 'upi') => {
    setPaymentModalType(type);
    setShowAddPaymentModal(true);
  };

  // Handler for updating billing address
  const handleUpdateBillingAddress = () => {
    setShowBillingAddressModal(true);
  };

  // Handler for saving billing address
  const handleSaveBillingAddress = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const result = await billingApiService.updateBillingAddress(billingInfo);
      if (result.success) {
        setShowBillingAddressModal(false);
      } else {
        setError(result.error || 'Failed to update billing address. Please try again.');
      }
    } catch (err) {
      console.error('Update billing address error:', err);
      setError('Failed to update billing address. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handler for downloading invoice
  const handleDownloadInvoice = async (payment: PaymentHistory) => {
    if (payment.invoiceUrl) {
      window.open(payment.invoiceUrl, '_blank');
    } else {
      setError('Invoice download not available for this payment.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  // Show error banner if there's an error
  const ErrorBanner = error ? (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-4 p-4 bg-red-900/20 border border-red-500/30 rounded-xl"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Icon name="AlertCircle" className="w-5 h-5 text-red-400" />
          <span className="text-red-200">{error}</span>
        </div>
        <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300">
          <Icon name="X" className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  ) : null;

  return (
    <div className="space-y-8">
      {ErrorBanner}

      {/* Current Plan Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl p-6 border border-purple-500/30"
      >
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <h3 className="text-2xl font-bold text-white">{currentPlan.name} Plan</h3>
              <span className="px-3 py-1 bg-green-500/20 text-green-400 text-xs rounded-full font-medium">
                Active
              </span>
            </div>
            <p className="text-gray-400">
              Your subscription renews on <span className="text-white font-medium">{renewalDate || 'Not available'}</span>
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-white">{formatCurrency(currentPlan.price)}</div>
            <div className="text-gray-400 text-sm">per month</div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-800/50 rounded-xl p-4">
            <div className="flex items-center space-x-2 text-gray-400 text-sm mb-1">
              <Icon name="Users" className="w-4 h-4" />
              <span>Team Members</span>
            </div>
            <div className="text-xl font-bold text-white">
              {usageSummary.find(u => u.resource === 'Team Members')?.used ?? 0} / {formatNumber(currentPlan.limits.teamMembers)}
            </div>
          </div>
          <div className="bg-gray-800/50 rounded-xl p-4">
            <div className="flex items-center space-x-2 text-gray-400 text-sm mb-1">
              <Icon name="Briefcase" className="w-4 h-4" />
              <span>Clients</span>
            </div>
            <div className="text-xl font-bold text-white">
              {usageSummary.find(u => u.resource === 'Clients')?.used ?? 0} / {formatNumber(currentPlan.limits.clients)}
            </div>
          </div>
          <div className="bg-gray-800/50 rounded-xl p-4">
            <div className="flex items-center space-x-2 text-gray-400 text-sm mb-1">
              <Icon name="Sparkles" className="w-4 h-4" />
              <span>AI Credits</span>
            </div>
            <div className="text-xl font-bold text-white">
              {formatNumber(usageSummary.find(u => u.resource === 'AI Credits')?.used ?? 0)} / {formatNumber(currentPlan.limits.aiCredits)}
            </div>
          </div>
          <div className="bg-gray-800/50 rounded-xl p-4">
            <div className="flex items-center space-x-2 text-gray-400 text-sm mb-1">
              <Icon name="HardDrive" className="w-4 h-4" />
              <span>Storage</span>
            </div>
            <div className="text-xl font-bold text-white">
              {(usageSummary.find(u => u.resource === 'Storage')?.used ?? 0).toFixed(1)} / {currentPlan.limits.storage} GB
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowUpgradeModal(true)}
            className="px-6 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-medium"
          >
            Upgrade Plan
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleManagePayment}
            disabled={isProcessing}
            className="px-6 py-2 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors disabled:opacity-50"
          >
            {isProcessing ? 'Loading...' : 'Manage Payment Method'}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowCancelModal(true)}
            className="px-6 py-2 text-red-400 hover:text-red-300 transition-colors"
          >
            Cancel Subscription
          </motion.button>
        </div>
      </motion.div>

      {/* Usage Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
          <Icon name="BarChart3" className="w-5 h-5 text-purple-400" />
          <span>Current Usage</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {usageSummary.map((usage, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">{usage.resource}</span>
                <span className="text-white font-medium">
                  {formatNumber(usage.used)} / {formatNumber(usage.limit)}
                </span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${usage.percentage}%` }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className={`h-full rounded-full ${getUsageColor(usage.percentage)}`}
                />
              </div>
              <div className="text-xs text-gray-500 text-right">{usage.percentage}% used</div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Upgrade Options */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-4"
      >
        <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
          <Icon name="Rocket" className="w-5 h-5 text-purple-400" />
          <span>Upgrade Options</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentPlan.id;
            const isDowngrade = plans.indexOf(plan) < plans.indexOf(currentPlan);

            return (
              <motion.div
                key={plan.id}
                whileHover={{ scale: isCurrent ? 1 : 1.02 }}
                className={`rounded-2xl p-5 border transition-all ${
                  isCurrent
                    ? 'bg-purple-600/20 border-purple-500/50'
                    : 'bg-gray-800/50 border-gray-700/50 hover:border-purple-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-white">{plan.name}</h4>
                  {isCurrent && (
                    <span className="px-2 py-0.5 bg-purple-500/30 text-purple-300 text-xs rounded-full">
                      Current
                    </span>
                  )}
                </div>
                <div className="mb-4">
                  <span className="text-2xl font-bold text-white">{formatCurrency(plan.price)}</span>
                  <span className="text-gray-400 text-sm">/mo</span>
                </div>
                <ul className="space-y-2 mb-4 text-sm">
                  <li className="flex items-center space-x-2 text-gray-300">
                    <Icon name="Users" className="w-4 h-4 text-purple-400" />
                    <span>{formatNumber(plan.limits.teamMembers)} team members</span>
                  </li>
                  <li className="flex items-center space-x-2 text-gray-300">
                    <Icon name="Sparkles" className="w-4 h-4 text-purple-400" />
                    <span>{formatNumber(plan.limits.aiCredits)} AI credits</span>
                  </li>
                  <li className="flex items-center space-x-2 text-gray-300">
                    <Icon name="HardDrive" className="w-4 h-4 text-purple-400" />
                    <span>{plan.limits.storage} GB storage</span>
                  </li>
                </ul>
                {!isCurrent && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleUpgrade(plan)}
                    className={`w-full py-2 rounded-xl font-medium transition-colors ${
                      isDowngrade
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                    }`}
                  >
                    {isDowngrade ? 'Downgrade' : 'Upgrade'}
                  </motion.button>
                )}
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Payment History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
            <Icon name="Receipt" className="w-5 h-5 text-purple-400" />
            <span>Payment History</span>
          </h3>
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={handleViewAllInvoices}
            disabled={isProcessing}
            className="text-purple-400 text-sm hover:text-purple-300 transition-colors disabled:opacity-50"
          >
            {isProcessing ? 'Loading...' : 'View All Invoices'}
          </motion.button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-gray-400 text-sm border-b border-gray-700">
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Description</th>
                <th className="pb-3 font-medium">Amount</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Payment Method</th>
                <th className="pb-3 font-medium text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/50">
              {paymentHistory.map((payment) => (
                <tr key={payment.id} className="text-sm">
                  <td className="py-4 text-gray-300">
                    {new Date(payment.date).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="py-4 text-white">{payment.description}</td>
                  <td className="py-4 text-white font-medium">{formatCurrency(payment.amount)}</td>
                  <td className="py-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(
                        payment.status
                      )}`}
                    >
                      {payment.status}
                    </span>
                  </td>
                  <td className="py-4 text-gray-400">{payment.paymentMethod}</td>
                  <td className="py-4 text-right">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      onClick={() => handleDownloadInvoice(payment)}
                      className="text-purple-400 hover:text-purple-300 transition-colors"
                      title={payment.invoiceUrl ? 'Download Invoice' : 'Invoice not available'}
                    >
                      <Icon name="Download" className="w-4 h-4" />
                    </motion.button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Billing Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        {/* Payment Method */}
        <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <Icon name="CreditCard" className="w-5 h-5 text-purple-400" />
            <span>Payment Method</span>
          </h3>
          {paymentMethod ? (
            <div className="flex items-center space-x-4 p-4 bg-gray-900/50 rounded-xl">
              <div className="w-12 h-8 bg-gradient-to-r from-blue-600 to-blue-800 rounded flex items-center justify-center">
                <span className="text-white text-xs font-bold">
                  {paymentMethod.brand?.toUpperCase() || 'CARD'}
                </span>
              </div>
              <div className="flex-1">
                <div className="text-white font-medium">
                  **** **** **** {paymentMethod.last4 || '****'}
                </div>
                <div className="text-gray-400 text-sm">
                  Expires {paymentMethod.expMonth?.toString().padStart(2, '0') || '--'}/{paymentMethod.expYear || '----'}
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={handleChangePaymentMethod}
                disabled={isProcessing}
                className="text-purple-400 hover:text-purple-300 text-sm disabled:opacity-50"
              >
                {isProcessing ? '...' : 'Change'}
              </motion.button>
            </div>
          ) : (
            <div className="p-4 bg-gray-900/50 rounded-xl text-center">
              <Icon name="CreditCard" className="w-8 h-8 text-gray-500 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">No payment method on file</p>
            </div>
          )}
          <div className="mt-4 flex space-x-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              onClick={() => handleAddPaymentMethod('upi')}
              className="flex-1 py-2 bg-gray-700 text-white rounded-xl text-sm hover:bg-gray-600 transition-colors"
            >
              Add UPI
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              onClick={() => handleAddPaymentMethod('card')}
              className="flex-1 py-2 bg-gray-700 text-white rounded-xl text-sm hover:bg-gray-600 transition-colors"
            >
              Add Card
            </motion.button>
          </div>
        </div>

        {/* Billing Address */}
        <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <Icon name="MapPin" className="w-5 h-5 text-purple-400" />
            <span>Billing Address</span>
          </h3>
          <div className="p-4 bg-gray-900/50 rounded-xl">
            <div className="text-white font-medium">
              {billingInfo.companyName || 'Company Name Not Set'}
            </div>
            <div className="text-gray-400 text-sm mt-1">
              {billingInfo.address || 'Address not set'}<br />
              {billingInfo.city && billingInfo.state ? `${billingInfo.city}, ${billingInfo.state} ${billingInfo.postalCode}` : 'City, State not set'}<br />
              {billingInfo.country}
            </div>
            {billingInfo.gstin && (
              <div className="text-gray-400 text-sm mt-2">
                GSTIN: {billingInfo.gstin}
              </div>
            )}
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={handleUpdateBillingAddress}
            className="mt-4 w-full py-2 bg-gray-700 text-white rounded-xl text-sm hover:bg-gray-600 transition-colors"
          >
            Update Billing Address
          </motion.button>
        </div>
      </motion.div>

      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowUpgradeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 rounded-2xl p-6 max-w-lg w-full"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">
                  {selectedPlan && plans.indexOf(selectedPlan) < plans.indexOf(currentPlan)
                    ? 'Downgrade'
                    : 'Upgrade'}{' '}
                  to {selectedPlan?.name}
                </h3>
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <Icon name="X" className="w-5 h-5" />
                </button>
              </div>

              {selectedPlan && (
                <>
                  <div className="bg-gray-900/50 rounded-xl p-4 mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-gray-400">New Plan</span>
                      <span className="text-white font-bold text-xl">
                        {formatCurrency(selectedPlan.price)}/mo
                      </span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Current Plan ({currentPlan.name})</span>
                        <span className="text-white">{formatCurrency(currentPlan.price)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Difference</span>
                        <span
                          className={
                            selectedPlan.price > currentPlan.price ? 'text-red-400' : 'text-green-400'
                          }
                        >
                          {selectedPlan.price > currentPlan.price ? '+' : '-'}
                          {formatCurrency(Math.abs(selectedPlan.price - currentPlan.price))}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mb-6">
                    <h4 className="text-white font-medium mb-3">What's included:</h4>
                    <ul className="space-y-2">
                      {selectedPlan.features.slice(0, 5).map((feature, index) => (
                        <li key={index} className="flex items-center space-x-2 text-sm text-gray-300">
                          <Icon name="Check" className="w-4 h-4 text-green-400" />
                          <span>{feature}</span>
                        </li>
                      ))}
                      {selectedPlan.features.length > 5 && (
                        <li className="text-purple-400 text-sm">
                          +{selectedPlan.features.length - 5} more features
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="flex space-x-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowUpgradeModal(false)}
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={confirmUpgrade}
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-medium disabled:opacity-50"
                    >
                      {isProcessing ? 'Processing...' : `Confirm ${plans.indexOf(selectedPlan) < plans.indexOf(currentPlan) ? 'Downgrade' : 'Upgrade'}`}
                    </motion.button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cancel Subscription Modal */}
      <AnimatePresence>
        {showCancelModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowCancelModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 rounded-2xl p-6 max-w-md w-full"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Icon name="AlertTriangle" className="w-8 h-8 text-red-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Cancel Subscription?</h3>
                <p className="text-gray-400 text-sm">
                  Are you sure you want to cancel your subscription? You'll lose access to all premium
                  features at the end of your billing period.
                </p>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Current Period Ends</span>
                  <span className="text-white font-medium">{renewalDate || 'Not available'}</span>
                </div>
                <p className="text-gray-500 text-xs mt-2">
                  You can continue using all features until this date.
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm text-gray-400 mb-2">
                  Help us improve: Why are you cancelling? (optional)
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 resize-none"
                  placeholder="We'd love to know why you're leaving..."
                />
              </div>

              <div className="flex space-x-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setShowCancelModal(false);
                    setCancelReason('');
                  }}
                  className="flex-1 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-medium"
                >
                  Keep Subscription
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCancelSubscription}
                  disabled={isProcessing}
                  className="flex-1 py-3 bg-red-600/20 text-red-400 rounded-xl hover:bg-red-600/30 transition-colors disabled:opacity-50"
                >
                  {isProcessing ? 'Cancelling...' : 'Cancel Anyway'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Payment Method Modal */}
      <AnimatePresence>
        {showAddPaymentModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAddPaymentModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 rounded-2xl p-6 max-w-md w-full"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">
                  Add {paymentModalType === 'upi' ? 'UPI' : 'Card'}
                </h3>
                <button
                  onClick={() => setShowAddPaymentModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <Icon name="X" className="w-5 h-5" />
                </button>
              </div>

              <div className="text-center py-8">
                <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Icon name={paymentModalType === 'upi' ? 'Smartphone' : 'CreditCard'} className="w-8 h-8 text-purple-400" />
                </div>
                <p className="text-gray-400 mb-4">
                  To add a new {paymentModalType === 'upi' ? 'UPI ID' : 'payment card'}, you'll be redirected to our secure payment portal.
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleChangePaymentMethod}
                  disabled={isProcessing}
                  className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-medium disabled:opacity-50"
                >
                  {isProcessing ? 'Redirecting...' : 'Continue to Payment Portal'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Billing Address Modal */}
      <AnimatePresence>
        {showBillingAddressModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowBillingAddressModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Update Billing Address</h3>
                <button
                  onClick={() => setShowBillingAddressModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <Icon name="X" className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Company Name</label>
                  <input
                    type="text"
                    value={billingInfo.companyName}
                    onChange={(e) => setBillingInfo(prev => ({ ...prev, companyName: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                    placeholder="Your Company Name"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Address</label>
                  <input
                    type="text"
                    value={billingInfo.address}
                    onChange={(e) => setBillingInfo(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                    placeholder="Street Address"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">City</label>
                    <input
                      type="text"
                      value={billingInfo.city}
                      onChange={(e) => setBillingInfo(prev => ({ ...prev, city: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">State</label>
                    <input
                      type="text"
                      value={billingInfo.state}
                      onChange={(e) => setBillingInfo(prev => ({ ...prev, state: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                      placeholder="State"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Postal Code</label>
                    <input
                      type="text"
                      value={billingInfo.postalCode}
                      onChange={(e) => setBillingInfo(prev => ({ ...prev, postalCode: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                      placeholder="Postal Code"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Country</label>
                    <input
                      type="text"
                      value={billingInfo.country}
                      onChange={(e) => setBillingInfo(prev => ({ ...prev, country: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                      placeholder="Country"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">GSTIN (Optional)</label>
                  <input
                    type="text"
                    value={billingInfo.gstin}
                    onChange={(e) => setBillingInfo(prev => ({ ...prev, gstin: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                    placeholder="e.g., 29ABCDE1234F1Z5"
                  />
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowBillingAddressModal(false)}
                  className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSaveBillingAddress}
                  disabled={isProcessing}
                  className="flex-1 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-medium disabled:opacity-50"
                >
                  {isProcessing ? 'Saving...' : 'Save Address'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default BillingSettings;
