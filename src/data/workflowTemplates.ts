// ============================================
// ADVANCED WORKFLOW TEMPLATES v2.0
// Pre-built, production-ready workflow templates
// ============================================

export interface WorkflowNode {
  id: string;
  type: string;
  component_id: string;
  position: { x: number; y: number };
  config: Record<string, any>;
}

export interface WorkflowConnection {
  from_node: string;
  from_output: number;
  to_node: string;
  to_input: number;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  complexity: 'simple' | 'intermediate' | 'advanced' | 'expert';
  tags: string[];
  use_cases: string[];
  estimated_setup_time: string;
  nodes: WorkflowNode[];
  connections: WorkflowConnection[];
  variables: Record<string, any>;
  version: string;
  author?: string;
  last_updated: string;
  thumbnail?: string;
  documentation_url?: string;
}

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: 'email_welcome_sequence',
    name: 'Email Welcome Sequence',
    description: 'Automated welcome email series for new subscribers with personalization and engagement tracking',
    category: 'email',
    complexity: 'simple',
    tags: ['email', 'marketing', 'automation', 'onboarding'],
    use_cases: [
      'Onboard new newsletter subscribers',
      'Welcome new customers after purchase',
      'Engage trial users with product education'
    ],
    estimated_setup_time: '10 minutes',
    nodes: [
      {
        id: 'trigger_1',
        type: 'trigger',
        component_id: 'webhook_trigger',
        position: { x: 100, y: 300 },
        config: {
          http_method: 'POST',
          path: '/webhooks/new-subscriber',
          authentication: 'api_key',
          api_key_header: 'X-API-Key',
          rate_limit: 100
        }
      },
      {
        id: 'validate_1',
        type: 'logic',
        component_id: 'condition',
        position: { x: 300, y: 300 },
        config: {
          conditions: [
            {
              field: 'email',
              operator: 'is_not_empty'
            },
            {
              field: 'email',
              operator: 'matches_regex',
              value: '^[\\w-\\.]+@([\\w-]+\\.)+[\\w-]{2,4}$'
            }
          ],
          match_type: 'all'
        }
      },
      {
        id: 'crm_1',
        type: 'action',
        component_id: 'update_crm',
        position: { x: 500, y: 250 },
        config: {
          crm_system: 'hubspot',
          operation: 'upsert',
          record_type: 'contact',
          fields: {
            email: '{{$json.email}}',
            firstname: '{{$json.first_name}}',
            lastname: '{{$json.last_name}}',
            lifecyclestage: 'subscriber',
            hs_lead_status: 'NEW'
          },
          match_field: 'email',
          deduplicate: true
        }
      },
      {
        id: 'email_1',
        type: 'action',
        component_id: 'send_email',
        position: { x: 700, y: 250 },
        config: {
          email_service: 'sendgrid',
          to: '{{$json.email}}',
          from: 'welcome@company.com',
          subject: 'Welcome to {{company_name}}! 🎉',
          template_id: 'welcome_email_v1',
          personalization: {
            first_name: '{{$json.first_name}}',
            company_name: 'Your Company'
          },
          track_opens: true,
          track_clicks: true
        }
      },
      {
        id: 'delay_1',
        type: 'logic',
        component_id: 'delay',
        position: { x: 900, y: 250 },
        config: {
          delay_type: 'fixed_duration',
          duration: 24,
          unit: 'hours'
        }
      },
      {
        id: 'email_2',
        type: 'action',
        component_id: 'send_email',
        position: { x: 1100, y: 250 },
        config: {
          email_service: 'sendgrid',
          to: '{{$json.email}}',
          from: 'team@company.com',
          subject: 'Getting Started with {{company_name}}',
          template_id: 'getting_started_v1',
          personalization: {
            first_name: '{{$json.first_name}}',
            resources_link: 'https://company.com/resources'
          },
          track_opens: true,
          track_clicks: true
        }
      },
      {
        id: 'delay_2',
        type: 'logic',
        component_id: 'delay',
        position: { x: 1300, y: 250 },
        config: {
          delay_type: 'fixed_duration',
          duration: 3,
          unit: 'days'
        }
      },
      {
        id: 'email_3',
        type: 'action',
        component_id: 'send_email',
        position: { x: 1500, y: 250 },
        config: {
          email_service: 'sendgrid',
          to: '{{$json.email}}',
          from: 'success@company.com',
          subject: 'Your success is our priority',
          template_id: 'success_tips_v1',
          personalization: {
            first_name: '{{$json.first_name}}',
            success_stories_link: 'https://company.com/success-stories'
          },
          track_opens: true,
          track_clicks: true
        }
      }
    ],
    connections: [
      { from_node: 'trigger_1', from_output: 0, to_node: 'validate_1', to_input: 0 },
      { from_node: 'validate_1', from_output: 0, to_node: 'crm_1', to_input: 0 },
      { from_node: 'crm_1', from_output: 0, to_node: 'email_1', to_input: 0 },
      { from_node: 'email_1', from_output: 0, to_node: 'delay_1', to_input: 0 },
      { from_node: 'delay_1', from_output: 0, to_node: 'email_2', to_input: 0 },
      { from_node: 'email_2', from_output: 0, to_node: 'delay_2', to_input: 0 },
      { from_node: 'delay_2', from_output: 0, to_node: 'email_3', to_input: 0 }
    ],
    variables: {
      company_name: 'Your Company',
      from_email: 'hello@company.com'
    },
    version: '2.0.0',
    last_updated: '2025-01-10T00:00:00.000Z',
    documentation_url: '/docs/templates/email-welcome'
  },
  {
    id: 'smart_lead_scoring',
    name: 'AI-Powered Lead Scoring',
    description: 'Automatically score and qualify leads using AI analysis and route high-value leads to sales',
    category: 'crm',
    complexity: 'intermediate',
    tags: ['ai', 'crm', 'sales', 'lead-qualification'],
    use_cases: [
      'Qualify inbound leads automatically',
      'Prioritize sales outreach',
      'Identify hot leads for immediate follow-up'
    ],
    estimated_setup_time: '20 minutes',
    nodes: [
      {
        id: 'trigger_1',
        type: 'trigger',
        component_id: 'webhook_trigger',
        position: { x: 100, y: 400 },
        config: {
          http_method: 'POST',
          path: '/webhooks/new-lead',
          authentication: 'api_key'
        }
      },
      {
        id: 'ai_1',
        type: 'action',
        component_id: 'ai_gpt_analysis',
        position: { x: 300, y: 400 },
        config: {
          provider: 'openai',
          model: 'gpt-4-turbo',
          prompt: `Analyze this lead data and score from 0-100 based on:
- Company size and industry fit
- Job title/role seniority
- Engagement signals
- Budget indicators
- Timeline urgency

Lead Data: {{$json}}

Return JSON: {"score": 85, "reasoning": "explanation", "priority": "high/medium/low", "next_steps": ["action1", "action2"]}`,
          response_format: 'json',
          temperature: 0.3,
          max_tokens: 500
        }
      },
      {
        id: 'crm_1',
        type: 'action',
        component_id: 'update_crm',
        position: { x: 500, y: 400 },
        config: {
          crm_system: 'salesforce',
          operation: 'upsert',
          record_type: 'lead',
          fields: {
            email: '{{$json.email}}',
            company: '{{$json.company}}',
            title: '{{$json.job_title}}',
            lead_score__c: '{{$json.ai_response.score}}',
            lead_priority__c: '{{$json.ai_response.priority}}',
            ai_insights__c: '{{$json.ai_response.reasoning}}'
          },
          match_field: 'email'
        }
      },
      {
        id: 'condition_1',
        type: 'logic',
        component_id: 'condition',
        position: { x: 700, y: 400 },
        config: {
          conditions: [
            {
              field: 'ai_response.score',
              operator: 'greater_than',
              value: 80
            }
          ]
        }
      },
      {
        id: 'slack_1',
        type: 'action',
        component_id: 'slack_notification',
        position: { x: 900, y: 300 },
        config: {
          channel: '#sales-hot-leads',
          message: `🔥 High-Quality Lead Alert!

*Name:* {{$json.first_name}} {{$json.last_name}}
*Company:* {{$json.company}}
*Score:* {{$json.ai_response.score}}/100
*Priority:* {{$json.ai_response.priority}}

*AI Insights:* {{$json.ai_response.reasoning}}

*Next Steps:*
{{#each $json.ai_response.next_steps}}
• {{this}}
{{/each}}

<{{$json.crm_link}}|View in CRM>`,
          format: 'markdown',
          mention_users: ['@sales-team']
        }
      },
      {
        id: 'email_1',
        type: 'action',
        component_id: 'send_email',
        position: { x: 900, y: 500 },
        config: {
          email_service: 'sendgrid',
          to: '{{$json.email}}',
          from: 'sales@company.com',
          subject: "Let's explore how we can help {{$json.company}}",
          template_id: 'high_value_lead_outreach',
          personalization: {
            first_name: '{{$json.first_name}}',
            company: '{{$json.company}}'
          }
        }
      }
    ],
    connections: [
      { from_node: 'trigger_1', from_output: 0, to_node: 'ai_1', to_input: 0 },
      { from_node: 'ai_1', from_output: 0, to_node: 'crm_1', to_input: 0 },
      { from_node: 'crm_1', from_output: 0, to_node: 'condition_1', to_input: 0 },
      { from_node: 'condition_1', from_output: 0, to_node: 'slack_1', to_input: 0 },
      { from_node: 'condition_1', from_output: 0, to_node: 'email_1', to_input: 0 }
    ],
    variables: {},
    version: '2.0.0',
    last_updated: '2025-01-10T00:00:00.000Z',
    documentation_url: '/docs/templates/lead-scoring'
  },
  {
    id: 'social_media_campaign',
    name: 'Multi-Platform Social Campaign',
    description: 'Schedule and publish content across multiple social platforms with AI-generated variations',
    category: 'social',
    complexity: 'intermediate',
    tags: ['social-media', 'ai', 'content', 'marketing'],
    use_cases: [
      'Launch product announcements across all channels',
      'Schedule weekly content calendar',
      'Automate social media presence'
    ],
    estimated_setup_time: '15 minutes',
    nodes: [
      {
        id: 'trigger_1',
        type: 'trigger',
        component_id: 'schedule_trigger',
        position: { x: 100, y: 400 },
        config: {
          schedule_type: 'cron',
          cron_expression: '0 9,15 * * *',
          timezone: 'America/New_York',
          enabled: true
        }
      },
      {
        id: 'ai_1',
        type: 'action',
        component_id: 'ai_gpt_analysis',
        position: { x: 300, y: 400 },
        config: {
          provider: 'openai',
          model: 'gpt-4-turbo',
          prompt: `Generate 3 variations of this social media post, optimized for:
1. Twitter (280 chars, casual tone)
2. LinkedIn (professional, detailed)
3. Instagram (engaging, with emoji)

Topic: {{$json.topic}}
Key Points: {{$json.key_points}}

Return JSON with platform-specific content.`,
          response_format: 'json',
          temperature: 0.9
        }
      },
      {
        id: 'split_1',
        type: 'logic',
        component_id: 'split',
        position: { x: 500, y: 400 },
        config: {
          split_mode: 'by_field',
          split_field: 'platform',
          output_count: 3
        }
      },
      {
        id: 'social_twitter',
        type: 'action',
        component_id: 'post_social_media',
        position: { x: 700, y: 300 },
        config: {
          platforms: ['twitter'],
          content: '{{$json.twitter_content}}',
          hashtags: ['#ProductLaunch', '#Innovation'],
          schedule_time: '{{$json.schedule_time}}'
        }
      },
      {
        id: 'social_linkedin',
        type: 'action',
        component_id: 'post_social_media',
        position: { x: 700, y: 400 },
        config: {
          platforms: ['linkedin'],
          content: '{{$json.linkedin_content}}',
          schedule_time: '{{$json.schedule_time}}'
        }
      },
      {
        id: 'social_instagram',
        type: 'action',
        component_id: 'post_social_media',
        position: { x: 700, y: 500 },
        config: {
          platforms: ['instagram'],
          content: '{{$json.instagram_content}}',
          hashtags: ['#ProductLaunch', '#Innovation', '#NewProduct'],
          schedule_time: '{{$json.schedule_time}}'
        }
      },
      {
        id: 'merge_1',
        type: 'logic',
        component_id: 'merge',
        position: { x: 900, y: 400 },
        config: {
          merge_mode: 'wait_all',
          input_count: 3
        }
      },
      {
        id: 'slack_1',
        type: 'action',
        component_id: 'slack_notification',
        position: { x: 1100, y: 400 },
        config: {
          channel: '#marketing',
          message: '✅ Social media campaign published across all platforms!',
          format: 'markdown'
        }
      }
    ],
    connections: [
      { from_node: 'trigger_1', from_output: 0, to_node: 'ai_1', to_input: 0 },
      { from_node: 'ai_1', from_output: 0, to_node: 'split_1', to_input: 0 },
      { from_node: 'split_1', from_output: 0, to_node: 'social_twitter', to_input: 0 },
      { from_node: 'split_1', from_output: 1, to_node: 'social_linkedin', to_input: 0 },
      { from_node: 'split_1', from_output: 2, to_node: 'social_instagram', to_input: 0 },
      { from_node: 'social_twitter', from_output: 0, to_node: 'merge_1', to_input: 0 },
      { from_node: 'social_linkedin', from_output: 0, to_node: 'merge_1', to_input: 1 },
      { from_node: 'social_instagram', from_output: 0, to_node: 'merge_1', to_input: 2 },
      { from_node: 'merge_1', from_output: 0, to_node: 'slack_1', to_input: 0 }
    ],
    variables: {},
    version: '2.0.0',
    last_updated: '2025-01-10T00:00:00.000Z',
    documentation_url: '/docs/templates/social-campaign'
  },
  {
    id: 'data_sync_pipeline',
    name: 'Real-Time Data Sync Pipeline',
    description: 'Sync data between database, CRM, and data warehouse with transformation and validation',
    category: 'integration',
    complexity: 'advanced',
    tags: ['data', 'integration', 'etl', 'sync'],
    use_cases: [
      'Keep systems in sync in real-time',
      'Build data warehouses',
      'Migrate data between platforms'
    ],
    estimated_setup_time: '30 minutes',
    nodes: [
      {
        id: 'trigger_1',
        type: 'trigger',
        component_id: 'database_trigger',
        position: { x: 100, y: 400 },
        config: {
          database_type: 'postgresql',
          table_collection: 'customers',
          operation: ['insert', 'update'],
          cdc_method: 'log_based',
          polling_interval: 30
        }
      },
      {
        id: 'transform_1',
        type: 'action',
        component_id: 'data_transformation',
        position: { x: 300, y: 400 },
        config: {
          language: 'javascript',
          code: `// Transform database record to CRM format
const record = $json;
return {
  email: record.email,
  first_name: record.first_name,
  last_name: record.last_name,
  company: record.company_name,
  phone: record.phone,
  custom_fields: {
    customer_id: record.id,
    signup_date: record.created_at,
    total_purchases: record.order_count,
    lifetime_value: record.total_spent
  }
};`
        }
      },
      {
        id: 'split_1',
        type: 'logic',
        component_id: 'split',
        position: { x: 500, y: 400 },
        config: {
          split_mode: 'by_count',
          output_count: 2
        }
      },
      {
        id: 'crm_1',
        type: 'action',
        component_id: 'update_crm',
        position: { x: 700, y: 300 },
        config: {
          crm_system: 'hubspot',
          operation: 'upsert',
          record_type: 'contact',
          fields: '{{$json}}',
          match_field: 'email'
        }
      },
      {
        id: 'db_1',
        type: 'action',
        component_id: 'database_operation',
        position: { x: 700, y: 500 },
        config: {
          database_type: 'postgresql',
          operation: 'insert',
          query: `INSERT INTO data_warehouse.customers
                  (email, first_name, last_name, company, synced_at)
                  VALUES ($1, $2, $3, $4, NOW())
                  ON CONFLICT (email) DO UPDATE SET
                  first_name = $2, last_name = $3, company = $4, synced_at = NOW()`,
          parameters: {
            '$1': '{{$json.email}}',
            '$2': '{{$json.first_name}}',
            '$3': '{{$json.last_name}}',
            '$4': '{{$json.company}}'
          }
        }
      },
      {
        id: 'error_handler_1',
        type: 'logic',
        component_id: 'error_handler',
        position: { x: 900, y: 400 },
        config: {
          error_action: 'retry',
          retry_count: 3,
          retry_delay: 5000,
          exponential_backoff: true,
          alert_channels: ['slack'],
          log_errors: true
        }
      }
    ],
    connections: [
      { from_node: 'trigger_1', from_output: 0, to_node: 'transform_1', to_input: 0 },
      { from_node: 'transform_1', from_output: 0, to_node: 'split_1', to_input: 0 },
      { from_node: 'split_1', from_output: 0, to_node: 'crm_1', to_input: 0 },
      { from_node: 'split_1', from_output: 1, to_node: 'db_1', to_input: 0 },
      { from_node: 'crm_1', from_output: 0, to_node: 'error_handler_1', to_input: 0 },
      { from_node: 'db_1', from_output: 0, to_node: 'error_handler_1', to_input: 0 }
    ],
    variables: {},
    version: '2.0.0',
    last_updated: '2025-01-10T00:00:00.000Z',
    documentation_url: '/docs/templates/data-sync'
  },
  {
    id: 'ai_content_moderation',
    name: 'AI Content Moderation Pipeline',
    description: 'Automatically moderate user-generated content using AI with multi-tier review process',
    category: 'ai',
    complexity: 'advanced',
    tags: ['ai', 'moderation', 'safety', 'compliance'],
    use_cases: [
      'Moderate user comments and reviews',
      'Screen uploaded images and videos',
      'Ensure compliance with community guidelines'
    ],
    estimated_setup_time: '25 minutes',
    nodes: [
      {
        id: 'trigger_1',
        type: 'trigger',
        component_id: 'webhook_trigger',
        position: { x: 100, y: 400 },
        config: {
          http_method: 'POST',
          path: '/webhooks/content-submit',
          authentication: 'api_key',
          rate_limit: 1000
        }
      },
      {
        id: 'ai_1',
        type: 'action',
        component_id: 'ai_gpt_analysis',
        position: { x: 300, y: 400 },
        config: {
          provider: 'openai',
          model: 'gpt-4-turbo',
          prompt: `Analyze this content for moderation. Check for:
- Hate speech or harassment
- Violence or graphic content
- Spam or misleading information
- Personal information exposure
- Copyright violations

Content: {{$json.content}}

Return JSON: {
  "safe": true/false,
  "violations": ["type1", "type2"],
  "severity": "low/medium/high",
  "confidence": 0.95,
  "action": "approve/review/reject",
  "reasoning": "explanation"
}`,
          response_format: 'json',
          temperature: 0.1
        }
      },
      {
        id: 'switch_1',
        type: 'logic',
        component_id: 'switch',
        position: { x: 500, y: 400 },
        config: {
          expression: '{{$json.ai_response.action}}',
          cases: [
            { value: 'approve', output: 0 },
            { value: 'review', output: 1 },
            { value: 'reject', output: 2 }
          ],
          mode: 'exact_match'
        }
      },
      {
        id: 'db_approve',
        type: 'action',
        component_id: 'database_operation',
        position: { x: 700, y: 200 },
        config: {
          database_type: 'postgresql',
          operation: 'update',
          query: `UPDATE content SET status = 'approved', moderation_score = $1 WHERE id = $2`,
          parameters: {
            '$1': '{{$json.ai_response.confidence}}',
            '$2': '{{$json.content_id}}'
          }
        }
      },
      {
        id: 'slack_review',
        type: 'action',
        component_id: 'slack_notification',
        position: { x: 700, y: 400 },
        config: {
          channel: '#content-moderation',
          message: `⚠️ Content needs human review

*Content ID:* {{$json.content_id}}
*AI Confidence:* {{$json.ai_response.confidence}}
*Potential Violations:* {{$json.ai_response.violations}}
*Severity:* {{$json.ai_response.severity}}

*Reasoning:* {{$json.ai_response.reasoning}}

<{{$json.review_link}}|Review Content>`,
          format: 'markdown',
          mention_users: ['@content-team']
        }
      },
      {
        id: 'db_reject',
        type: 'action',
        component_id: 'database_operation',
        position: { x: 700, y: 600 },
        config: {
          database_type: 'postgresql',
          operation: 'update',
          query: `UPDATE content SET status = 'rejected', rejection_reason = $1 WHERE id = $2`,
          parameters: {
            '$1': '{{$json.ai_response.reasoning}}',
            '$2': '{{$json.content_id}}'
          }
        }
      },
      {
        id: 'email_reject',
        type: 'action',
        component_id: 'send_email',
        position: { x: 900, y: 600 },
        config: {
          email_service: 'sendgrid',
          to: '{{$json.user_email}}',
          from: 'noreply@company.com',
          subject: 'Content Submission Update',
          template_id: 'content_rejected',
          personalization: {
            reason: '{{$json.ai_response.reasoning}}'
          }
        }
      }
    ],
    connections: [
      { from_node: 'trigger_1', from_output: 0, to_node: 'ai_1', to_input: 0 },
      { from_node: 'ai_1', from_output: 0, to_node: 'switch_1', to_input: 0 },
      { from_node: 'switch_1', from_output: 0, to_node: 'db_approve', to_input: 0 },
      { from_node: 'switch_1', from_output: 1, to_node: 'slack_review', to_input: 0 },
      { from_node: 'switch_1', from_output: 2, to_node: 'db_reject', to_input: 0 },
      { from_node: 'db_reject', from_output: 0, to_node: 'email_reject', to_input: 0 }
    ],
    variables: {},
    version: '2.0.0',
    last_updated: '2025-01-10T00:00:00.000Z',
    documentation_url: '/docs/templates/content-moderation'
  }
];

export default WORKFLOW_TEMPLATES;
