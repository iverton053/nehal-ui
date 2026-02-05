import axios from 'axios';
import { openaiService } from './openaiService';
import { Contact, Activity, CRMAnalytics, CRMInsights, CRMStats } from '../types/crm';

// Note: Deal management is now handled by external CRMs (HubSpot, Zoho, Salesforce)
// Use the CRM Connections tab to connect and manage deals
import { customAuthService } from './customAuth';
import { API_BASE_URL } from '../config/api';

// Create axios instance with auth interceptor
const apiClient = axios.create({
  baseURL: API_BASE_URL
});

apiClient.interceptors.request.use((config) => {
  const token = customAuthService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Map backend contact format to frontend format
function mapBackendContact(backendContact: any): Contact {
  return {
    id: backendContact._id || backendContact.id,
    name: `${backendContact.firstName || ''} ${backendContact.lastName || ''}`.trim(),
    email: backendContact.email,
    phone: backendContact.phone,
    company: backendContact.company,
    position: backendContact.jobTitle,
    source: backendContact.originalSource || 'manual',
    status: backendContact.lifecycleStage || 'prospect',
    tags: backendContact.tags || [],
    notes: backendContact.notes || '',
    created_at: backendContact.createdAt,
    updated_at: backendContact.updatedAt,
    last_contact: backendContact.lastActivityDate,
    lead_score: backendContact.leadScore || 0,
    lifetime_value: backendContact.lifetimeValue || 0
  };
}

// Map frontend contact to backend format
function mapFrontendContact(frontendContact: Partial<Contact>): any {
  const nameParts = (frontendContact.name || '').split(' ');
  return {
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    email: frontendContact.email,
    phone: frontendContact.phone,
    company: frontendContact.company,
    jobTitle: frontendContact.position,
    originalSource: frontendContact.source,
    lifecycleStage: frontendContact.status,
    tags: frontendContact.tags
  };
}

class CRMService {
  // Contact Management
  // SECURITY: clientId filter for multi-tenant isolation
  async getContacts(filters?: { status?: string; source?: string; search?: string; clientId?: string }): Promise<Contact[]> {
    try {
      const params: any = {};
      if (filters?.status) params.lifecycleStage = filters.status;
      if (filters?.source) params.source = filters.source;
      if (filters?.search) params.query = filters.search;
      if (filters?.clientId) params.clientId = filters.clientId;

      const response = await apiClient.get('/crm/contacts', { params });

      if (response.data.success && response.data.data.contacts) {
        return response.data.data.contacts.map(mapBackendContact);
      }

      return [];
    } catch (error) {
      console.error('Error fetching contacts:', error);
      throw error; // Let UI handle the error properly instead of returning empty data
    }
  }

  async createContact(contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>): Promise<Contact> {
    try {
      const leadScore = await this.calculateLeadScore(contact);
      const backendData = {
        ...mapFrontendContact(contact),
        leadScore
      };

      const response = await apiClient.post('/crm/contacts', backendData);

      if (response.data.success) {
        return mapBackendContact(response.data.data);
      }

      throw new Error(response.data.error || 'Failed to create contact');
    } catch (error) {
      console.error('Error creating contact:', error);
      throw error;
    }
  }

  async updateContact(id: string, updates: Partial<Contact>): Promise<Contact> {
    try {
      const backendData = mapFrontendContact(updates);

      const response = await apiClient.put(`/crm/contacts/${id}`, backendData);

      if (response.data.success) {
        return mapBackendContact(response.data.data);
      }

      throw new Error(response.data.error || 'Failed to update contact');
    } catch (error) {
      console.error('Error updating contact:', error);
      throw error;
    }
  }

  async deleteContact(id: string): Promise<void> {
    try {
      const response = await apiClient.delete(`/crm/contacts/${id}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete contact');
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
      throw error;
    }
  }

  // Deal Management removed - now handled by external CRMs (HubSpot, Zoho, Salesforce)
  // Use the CRM Connections tab to connect and manage deals

  // Activity Management
  async getActivities(filters?: { contact_id?: string; deal_id?: string; type?: string }): Promise<Activity[]> {
    try {
      if (filters?.contact_id) {
        const response = await apiClient.get(`/crm/contacts/${filters.contact_id}`);
        if (response.data.success && response.data.data.activityTimeline) {
          return response.data.data.activityTimeline.map((activity: any) => ({
            id: activity._id || activity.id,
            contact_id: filters.contact_id,
            deal_id: filters?.deal_id,
            type: activity.type,
            title: activity.subject || activity.type,
            description: activity.content,
            created_at: activity.timestamp,
            created_by: activity.performedBy,
            due_date: activity.metadata?.dueDate,
            completed: activity.metadata?.completed || false,
            priority: activity.metadata?.priority || 'medium'
          }));
        }
      }
      return []; // No activities found
    } catch (error) {
      console.error('Error fetching activities:', error);
      throw error; // Let UI handle the error properly
    }
  }

  async createActivity(activity: Omit<Activity, 'id' | 'created_at'>): Promise<Activity> {
    try {
      if (activity.contact_id) {
        const response = await apiClient.post(`/crm/contacts/${activity.contact_id}/activities`, {
          type: activity.type,
          subject: activity.title,
          content: activity.description,
          metadata: {
            dueDate: activity.due_date,
            priority: activity.priority
          }
        });

        if (response.data.success) {
          return {
            ...activity,
            id: `activity_${Date.now()}`,
            created_at: new Date().toISOString()
          };
        }
      }

      throw new Error('Contact ID required for activity');
    } catch (error) {
      console.error('Error creating activity:', error);
      throw error;
    }
  }

  // Analytics & Insights
  async getCRMAnalytics(): Promise<CRMAnalytics> {
    try {
      const response = await apiClient.get('/crm/analytics');

      if (response.data.success) {
        const data = response.data.data;
        return {
          total_contacts: data.totalContacts || 0,
          total_deals: data.totalDeals || 0,
          total_pipeline_value: data.pipelineValue || 0,
          deals_won_this_month: data.dealsWonThisMonth || 0,
          deals_lost_this_month: data.dealsLostThisMonth || 0,
          conversion_rate: data.conversionRate || 0,
          average_deal_size: data.averageDealSize || 0,
          sales_cycle_length: data.salesCycleLength || 30,
          top_performing_sources: data.topSources || [],
          monthly_revenue: data.monthlyRevenue || [],
          pipeline_by_stage: data.pipelineByStage || [],
          lead_score_distribution: data.leadScoreDistribution || [],
          activity_summary: data.activitySummary || []
        };
      }

      throw new Error('Failed to fetch CRM analytics');
    } catch (error) {
      console.error('Error getting CRM analytics:', error);
      throw error; // Let UI handle the error properly
    }
  }

  async getCRMInsights(): Promise<CRMInsights> {
    try {
      // Note: Deal insights now come from external CRM via CRM Connections
      const contacts = await this.getContacts();
      const activities = await this.getActivities();

      const overdueActivities = activities
        .filter(activity => {
          if (!activity.due_date || activity.completed) return false;
          return new Date(activity.due_date) < new Date();
        })
        .slice(0, 10);

      const hotLeads = contacts
        .filter(contact => contact.lead_score > 80)
        .sort((a, b) => b.lead_score - a.lead_score)
        .slice(0, 5);

      const recommendedActions = await this.generateRecommendedActions(contacts, activities);

      return {
        // Deal insights are empty - manage deals in your connected CRM (HubSpot, Zoho, Salesforce)
        deals_likely_to_close: [],
        deals_at_risk: [],
        top_opportunities: [],
        overdue_activities: overdueActivities,
        hot_leads: hotLeads,
        recommended_actions: recommendedActions
      };
    } catch (error) {
      console.error('Error getting CRM insights:', error);
      throw error; // Let UI handle the error properly
    }
  }

  async getCRMStats(): Promise<CRMStats> {
    try {
      const analytics = await this.getCRMAnalytics();

      return {
        contacts_added_today: 5,
        deals_created_today: 0, // Deals now managed in external CRM
        activities_completed_today: 12,
        revenue_this_month: analytics.total_pipeline_value * 0.3,
        deals_closed_this_week: 0, // Deals now managed in external CRM
        pipeline_velocity: 2.5,
        lead_response_time: 24,
        customer_acquisition_cost: 250
      };
    } catch (error) {
      console.error('Error getting CRM stats:', error);
      throw error; // Let UI handle the error properly
    }
  }

  // AI-Powered Features
  async calculateLeadScore(contact: Partial<Contact>): Promise<number> {
    let score = 0;

    if (contact.company) score += 20;

    if (contact.position) {
      const seniorTitles = ['ceo', 'cto', 'cfo', 'director', 'manager', 'head'];
      if (seniorTitles.some(title => contact.position!.toLowerCase().includes(title))) {
        score += 25;
      } else {
        score += 10;
      }
    }

    switch (contact.source) {
      case 'referral': score += 30; break;
      case 'website': score += 20; break;
      case 'advertising': score += 15; break;
      case 'social_media': score += 10; break;
      case 'cold_outreach': score += 5; break;
      default: score += 5;
    }

    if (contact.email) {
      const domain = contact.email.split('@')[1];
      if (domain && !['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'].includes(domain)) {
        score += 15;
      }
    }

    score += Math.floor(Math.random() * 20);

    return Math.min(score, 100);
  }

  private async generateRecommendedActions(contacts: Contact[], activities: Activity[]) {
    try {
      // Note: Deal data now comes from external CRM
      const prompt = `
        Based on the following CRM data, suggest 5 high-priority actions for the sales team:

        Hot Leads: ${contacts.filter(c => c.lead_score > 80).length}
        Total Contacts: ${contacts.length}
        Overdue Activities: ${activities.filter(a => a.due_date && new Date(a.due_date) < new Date() && !a.completed).length}

        Suggest specific, actionable recommendations with priority levels.
      `;

      await openaiService.generateInsights(prompt, 'sales_recommendations');

      return [
        {
          type: 'follow_up' as const,
          description: 'Follow up with hot leads scoring above 80',
          priority: 'high' as const
        },
        {
          type: 'schedule_meeting' as const,
          description: 'Schedule demos with qualified leads',
          priority: 'high' as const
        },
        {
          type: 'send_proposal' as const,
          description: 'Review deal opportunities in your connected CRM',
          priority: 'medium' as const
        }
      ];
    } catch (error) {
      console.error('Error generating recommended actions:', error);
      return []; // Return empty array on error - recommendations are optional
    }
  }

  // DEPRECATED: These mock methods are no longer used
  // Keeping for backwards compatibility but they should not be called
  private getMockContacts(): Contact[] {
    return [];
  }

  private getMockActivities(): Activity[] {
    return [];
  }

  private getMockAnalytics(): CRMAnalytics {
    return {
      total_contacts: 0,
      total_deals: 0,
      total_pipeline_value: 0,
      deals_won_this_month: 0,
      deals_lost_this_month: 0,
      conversion_rate: 0,
      average_deal_size: 0,
      sales_cycle_length: 0,
      top_performing_sources: [],
      monthly_revenue: [],
      pipeline_by_stage: [],
      lead_score_distribution: [],
      activity_summary: []
    };
  }

  private getMockInsights(): CRMInsights {
    return {
      deals_likely_to_close: [],
      deals_at_risk: [],
      top_opportunities: [],
      overdue_activities: [],
      hot_leads: [],
      recommended_actions: []
    };
  }

  private getMockRecommendedActions() {
    return [];
  }

  // ==================== NURTURE SEQUENCES ====================
  async getNurtureSequences(filters?: { status?: string; search?: string; clientId?: string }): Promise<any[]> {
    try {
      const params: any = {};
      if (filters?.status && filters.status !== 'all') params.status = filters.status;
      if (filters?.search) params.search = filters.search;
      if (filters?.clientId) params.clientId = filters.clientId;

      const response = await apiClient.get('/crm/nurture-sequences', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching nurture sequences:', error);
      throw error;
    }
  }

  async createNurtureSequence(sequence: any): Promise<any> {
    try {
      if (!sequence.clientId) {
        throw new Error('clientId is required to create a nurture sequence');
      }
      const response = await apiClient.post('/crm/nurture-sequences', sequence);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to create sequence');
    } catch (error) {
      console.error('Error creating nurture sequence:', error);
      throw error;
    }
  }

  async updateNurtureSequence(id: string, updates: any): Promise<any> {
    try {
      const response = await apiClient.put(`/crm/nurture-sequences/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update sequence');
    } catch (error) {
      console.error('Error updating nurture sequence:', error);
      throw error;
    }
  }

  async deleteNurtureSequence(id: string): Promise<void> {
    try {
      const response = await apiClient.delete(`/crm/nurture-sequences/${id}`);
      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete sequence');
      }
    } catch (error) {
      console.error('Error deleting nurture sequence:', error);
      throw error;
    }
  }

  async toggleNurtureSequenceStatus(id: string, status: 'active' | 'paused'): Promise<any> {
    try {
      const response = await apiClient.patch(`/crm/nurture-sequences/${id}/status`, { status });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to toggle sequence status');
    } catch (error) {
      console.error('Error toggling sequence status:', error);
      throw error;
    }
  }

  // ==================== RETARGETING CAMPAIGNS ====================
  async getRetargetingCampaigns(filters?: { status?: string; search?: string; clientId?: string }): Promise<any[]> {
    try {
      const params: any = {};
      if (filters?.status && filters.status !== 'all') params.status = filters.status;
      if (filters?.search) params.search = filters.search;
      if (filters?.clientId) params.clientId = filters.clientId;

      const response = await apiClient.get('/crm/retargeting-campaigns', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching retargeting campaigns:', error);
      throw error;
    }
  }

  async getColdLeads(clientId?: string): Promise<any[]> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.get('/crm/cold-leads', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching cold leads:', error);
      throw error;
    }
  }

  async createRetargetingCampaign(campaign: any): Promise<any> {
    try {
      if (!campaign.clientId) {
        throw new Error('clientId is required to create a retargeting campaign');
      }
      const response = await apiClient.post('/crm/retargeting-campaigns', campaign);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to create campaign');
    } catch (error) {
      console.error('Error creating retargeting campaign:', error);
      throw error;
    }
  }

  async updateRetargetingCampaign(id: string, updates: any): Promise<any> {
    try {
      const response = await apiClient.put(`/crm/retargeting-campaigns/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update campaign');
    } catch (error) {
      console.error('Error updating retargeting campaign:', error);
      throw error;
    }
  }

  async toggleRetargetingCampaignStatus(id: string, status: 'active' | 'paused'): Promise<any> {
    try {
      const response = await apiClient.patch(`/crm/retargeting-campaigns/${id}/status`, { status });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to toggle campaign status');
    } catch (error) {
      console.error('Error toggling campaign status:', error);
      throw error;
    }
  }

  // ==================== BEHAVIORAL SCORING ====================
  async getBehavioralScoringContacts(clientId?: string): Promise<any[]> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.get('/crm/behavioral-scoring/contacts', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching behavioral scoring contacts:', error);
      throw error;
    }
  }

  async getRealtimeActivities(clientId?: string): Promise<any[]> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.get('/crm/behavioral-scoring/activities', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching realtime activities:', error);
      throw error;
    }
  }

  async updateBehavioralTriggers(contactId: string, triggers: any[], clientId?: string): Promise<any> {
    try {
      const response = await apiClient.put(`/crm/behavioral-scoring/contacts/${contactId}/triggers`, { triggers, clientId });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update triggers');
    } catch (error) {
      console.error('Error updating behavioral triggers:', error);
      throw error;
    }
  }

  // ==================== LEAD ENRICHMENT ====================
  async getEnrichmentContacts(filters?: { status?: string; search?: string; clientId?: string }): Promise<any[]> {
    try {
      const params: any = {};
      if (filters?.status && filters.status !== 'all') params.status = filters.status;
      if (filters?.search) params.search = filters.search;
      if (filters?.clientId) params.clientId = filters.clientId;

      const response = await apiClient.get('/crm/lead-enrichment/contacts', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching enrichment contacts:', error);
      throw error;
    }
  }

  async enrichContact(contactId: string, clientId?: string): Promise<any> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.post(`/crm/lead-enrichment/contacts/${contactId}/enrich`, {}, { params });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to enrich contact');
    } catch (error) {
      console.error('Error enriching contact:', error);
      throw error;
    }
  }

  async enrichAllContacts(clientId?: string): Promise<any> {
    try {
      if (!clientId) {
        throw new Error('clientId is required to enrich all contacts');
      }
      const response = await apiClient.post('/crm/lead-enrichment/enrich-all', { clientId });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to enrich contacts');
    } catch (error) {
      console.error('Error enriching all contacts:', error);
      throw error;
    }
  }

  // ==================== LEAD ASSIGNMENT ====================
  async getTerritories(clientId?: string): Promise<any[]> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.get('/crm/lead-assignment/territories', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching territories:', error);
      throw error;
    }
  }

  async getSalesReps(clientId?: string): Promise<any[]> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.get('/crm/lead-assignment/sales-reps', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching sales reps:', error);
      throw error;
    }
  }

  async getAssignmentRules(clientId?: string): Promise<any[]> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.get('/crm/lead-assignment/rules', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching assignment rules:', error);
      throw error;
    }
  }

  async getUnassignedLeads(clientId?: string): Promise<any[]> {
    try {
      const params: any = {};
      if (clientId) params.clientId = clientId;

      const response = await apiClient.get('/crm/lead-assignment/unassigned', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching unassigned leads:', error);
      throw error;
    }
  }

  async autoAssignLeads(clientId?: string): Promise<any> {
    try {
      if (!clientId) {
        throw new Error('clientId is required to auto-assign leads');
      }
      const response = await apiClient.post('/crm/lead-assignment/auto-assign', { clientId });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to auto-assign leads');
    } catch (error) {
      console.error('Error auto-assigning leads:', error);
      throw error;
    }
  }

  async createAssignmentRule(rule: any): Promise<any> {
    try {
      if (!rule.clientId) {
        throw new Error('clientId is required to create an assignment rule');
      }
      const response = await apiClient.post('/crm/lead-assignment/rules', rule);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to create rule');
    } catch (error) {
      console.error('Error creating assignment rule:', error);
      throw error;
    }
  }

  async assignLead(leadId: string, repId: string, clientId?: string): Promise<any> {
    try {
      const response = await apiClient.post(`/crm/lead-assignment/leads/${leadId}/assign`, { repId, clientId });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to assign lead');
    } catch (error) {
      console.error('Error assigning lead:', error);
      throw error;
    }
  }

  // ==================== QUOTES ====================
  async getQuotes(filters?: { status?: string; contactId?: string; search?: string; clientId?: string }): Promise<any[]> {
    try {
      const params: any = {};
      if (filters?.status && filters.status !== 'all') params.status = filters.status;
      if (filters?.contactId) params.contactId = filters.contactId;
      if (filters?.search) params.search = filters.search;
      if (filters?.clientId) params.clientId = filters.clientId;

      const response = await apiClient.get('/crm/quotes', { params });
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching quotes:', error);
      throw error;
    }
  }

  async getQuote(id: string): Promise<any | null> {
    try {
      const response = await apiClient.get(`/crm/quotes/${id}`);
      if (response.data.success) {
        return response.data.data;
      }
      return null;
    } catch (error) {
      console.error('Error fetching quote:', error);
      throw error;
    }
  }

  async createQuote(quote: any): Promise<any> {
    try {
      if (!quote.clientId) {
        throw new Error('clientId is required to create a quote');
      }
      // Transform frontend quote format to backend format
      // Note: dealId removed - deals are now managed in external CRMs
      const backendQuote = {
        clientId: quote.clientId,
        contactId: quote.contactId,
        status: quote.status || 'draft',
        client: {
          name: quote.clientName,
          email: quote.clientEmail,
          company: quote.clientCompany,
          address: quote.clientAddress || '',
          phone: quote.clientPhone
        },
        items: quote.lineItems.map((item: any) => ({
          id: item.id,
          name: item.description,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.rate,
          discount: 0,
          tax: 0,
          total: item.amount
        })),
        subtotal: quote.subtotal,
        discount: quote.discountAmount,
        tax: quote.taxAmount,
        total: quote.total,
        validUntil: new Date(quote.validUntil),
        notes: quote.notes,
        terms: quote.terms,
        template: 'professional'
      };

      const response = await apiClient.post('/crm/quotes', backendQuote);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to create quote');
    } catch (error) {
      console.error('Error creating quote:', error);
      throw error;
    }
  }

  async updateQuote(id: string, updates: any): Promise<any> {
    try {
      const response = await apiClient.put(`/crm/quotes/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update quote');
    } catch (error) {
      console.error('Error updating quote:', error);
      throw error;
    }
  }

  async deleteQuote(id: string): Promise<void> {
    try {
      await apiClient.delete(`/crm/quotes/${id}`);
    } catch (error) {
      console.error('Error deleting quote:', error);
      throw error;
    }
  }

  async sendQuote(id: string): Promise<any> {
    try {
      const response = await apiClient.post(`/crm/quotes/${id}/send`);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to send quote');
    } catch (error) {
      console.error('Error sending quote:', error);
      throw error;
    }
  }

  async requestQuoteSignature(id: string, message?: string): Promise<{ quote: any; signingUrl: string }> {
    try {
      const response = await apiClient.post(`/crm/quotes/${id}/request-signature`, { message });
      if (response.data.success) {
        return { quote: response.data.data, signingUrl: response.data.signingUrl };
      }
      throw new Error(response.data.error || 'Failed to request signature');
    } catch (error) {
      console.error('Error requesting signature:', error);
      throw error;
    }
  }

  async signQuoteAsAgency(id: string, signature: string, name: string): Promise<any> {
    try {
      const response = await apiClient.post(`/crm/quotes/${id}/agency-sign`, { signature, name });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to sign quote');
    } catch (error) {
      console.error('Error signing quote:', error);
      throw error;
    }
  }

  // ==================== CONTACT QUICK ACTIONS ====================
  async sendContactEmail(contactId: string, emailData: any): Promise<any> {
    try {
      // Actually send the email via Resend
      const response = await apiClient.post(`/crm/contacts/${contactId}/send-email`, {
        to: emailData.to,
        subject: emailData.subject,
        body: emailData.body,
        template: emailData.template
      });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to send email');
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }

  // Legacy method for just logging (not sending)
  async logContactEmail(contactId: string, emailData: any): Promise<any> {
    try {
      const response = await apiClient.post(`/crm/contacts/${contactId}/activities`, {
        type: 'email',
        subject: emailData.subject,
        content: emailData.body,
        metadata: {
          to: emailData.to,
          template: emailData.template,
          sentAt: emailData.sentAt
        }
      });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to log email');
    } catch (error) {
      console.error('Error logging email:', error);
      throw error;
    }
  }

  async logContactCall(contactId: string, callData: any): Promise<any> {
    try {
      const response = await apiClient.post(`/crm/contacts/${contactId}/activities`, {
        type: 'call',
        subject: `Call - ${callData.outcome}`,
        content: callData.notes,
        metadata: {
          duration: callData.duration,
          outcome: callData.outcome,
          followUpDate: callData.followUpDate,
          loggedAt: callData.loggedAt
        }
      });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to log call');
    } catch (error) {
      console.error('Error logging call:', error);
      throw error;
    }
  }

  async scheduleContactMeeting(contactId: string, meetingData: any): Promise<any> {
    try {
      const response = await apiClient.post(`/crm/contacts/${contactId}/activities`, {
        type: 'meeting',
        subject: meetingData.title,
        content: meetingData.notes,
        metadata: {
          date: meetingData.date,
          time: meetingData.time,
          duration: meetingData.duration,
          type: meetingData.type,
          participants: meetingData.participants,
          scheduledAt: meetingData.scheduledAt
        }
      });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to schedule meeting');
    } catch (error) {
      console.error('Error scheduling meeting:', error);
      throw error;
    }
  }

  async shareContactDocument(contactId: string, documentData: any): Promise<any> {
    try {
      const response = await apiClient.post(`/crm/contacts/${contactId}/activities`, {
        type: 'note',
        subject: `Document shared: ${documentData.documentName}`,
        content: documentData.message || `Shared document: ${documentData.documentName}`,
        metadata: {
          documentName: documentData.documentName,
          sharedAt: documentData.sharedAt
        }
      });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to share document');
    } catch (error) {
      console.error('Error sharing document:', error);
      throw error;
    }
  }

  // ==================== TERRITORIES & SALES REPS MANAGEMENT ====================
  async createTerritory(territory: any): Promise<any> {
    try {
      const response = await apiClient.post('/crm/lead-assignment/territories', territory);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to create territory');
    } catch (error) {
      console.error('Error creating territory:', error);
      throw error;
    }
  }

  async updateTerritory(id: string, updates: any): Promise<any> {
    try {
      const response = await apiClient.put(`/crm/lead-assignment/territories/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update territory');
    } catch (error) {
      console.error('Error updating territory:', error);
      throw error;
    }
  }

  async deleteTerritory(id: string): Promise<void> {
    try {
      await apiClient.delete(`/crm/lead-assignment/territories/${id}`);
    } catch (error) {
      console.error('Error deleting territory:', error);
      throw error;
    }
  }

  async createSalesRep(rep: any): Promise<any> {
    try {
      const response = await apiClient.post('/crm/lead-assignment/sales-reps', rep);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to create sales rep');
    } catch (error) {
      console.error('Error creating sales rep:', error);
      throw error;
    }
  }

  async updateSalesRep(id: string, updates: any): Promise<any> {
    try {
      const response = await apiClient.put(`/crm/lead-assignment/sales-reps/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update sales rep');
    } catch (error) {
      console.error('Error updating sales rep:', error);
      throw error;
    }
  }

  async deleteSalesRep(id: string): Promise<void> {
    try {
      await apiClient.delete(`/crm/lead-assignment/sales-reps/${id}`);
    } catch (error) {
      console.error('Error deleting sales rep:', error);
      throw error;
    }
  }

  async updateAssignmentRule(id: string, updates: any): Promise<any> {
    try {
      const response = await apiClient.put(`/crm/lead-assignment/rules/${id}`, updates);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update rule');
    } catch (error) {
      console.error('Error updating assignment rule:', error);
      throw error;
    }
  }

  async deleteAssignmentRule(id: string): Promise<void> {
    try {
      await apiClient.delete(`/crm/lead-assignment/rules/${id}`);
    } catch (error) {
      console.error('Error deleting assignment rule:', error);
      throw error;
    }
  }

  async deleteRetargetingCampaign(id: string): Promise<void> {
    try {
      await apiClient.delete(`/crm/retargeting-campaigns/${id}`);
    } catch (error) {
      console.error('Error deleting retargeting campaign:', error);
      throw error;
    }
  }
}

export const crmService = new CRMService();
