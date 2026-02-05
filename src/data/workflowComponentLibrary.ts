// ============================================
// ADVANCED WORKFLOW COMPONENT LIBRARY v2.0
// Production-ready components for no-code workflow builder
// ============================================

export interface ComponentConfig {
  type: string;
  options?: any[];
  default?: any;
  required?: boolean;
  placeholder?: string;
  description?: string;
  min?: number;
  max?: number;
  step?: number;
  minLength?: number;
  maxLength?: number;
  accept?: string;
  multiple?: boolean;
  language?: string;
}

export interface WorkflowComponent {
  id: string;
  name: string;
  description: string;
  category: string;
  complexity: 'simple' | 'intermediate' | 'advanced' | 'expert';
  icon: string;
  color: string;
  config: Record<string, ComponentConfig>;
  outputs: number | 'dynamic';
  inputs?: number | 'dynamic';
  output_names?: string[];
  estimated_execution_time: string;
  cost_estimate?: string;
  requires_credentials?: boolean;
  documentation_url?: string;
}

export interface ComponentLibrary {
  version: string;
  last_updated: string;
  triggers: WorkflowComponent[];
  actions: WorkflowComponent[];
  logic: WorkflowComponent[];
  utilities: WorkflowComponent[];
  integrations: WorkflowComponent[];
}

export const WORKFLOW_COMPONENT_LIBRARY: ComponentLibrary = {
  version: '2.0.0',
  last_updated: new Date().toISOString(),

  triggers: [
    {
      id: 'webhook_trigger',
      name: 'Webhook Trigger',
      description: 'Receive data from external systems via HTTP webhook',
      category: 'integration',
      complexity: 'simple',
      icon: 'webhook',
      color: '#4CAF50',
      config: {
        http_method: {
          type: 'select',
          options: ['POST', 'GET', 'PUT', 'DELETE', 'PATCH'],
          default: 'POST',
          description: 'HTTP method to accept'
        },
        path: {
          type: 'string',
          required: true,
          placeholder: '/webhook/your-path',
          description: 'Unique webhook URL path'
        },
        authentication: {
          type: 'select',
          options: ['none', 'api_key', 'jwt', 'hmac', 'basic_auth'],
          default: 'none',
          description: 'Authentication method'
        },
        api_key_header: {
          type: 'string',
          placeholder: 'X-API-Key',
          description: 'Header name for API key (if using api_key auth)'
        },
        rate_limit: {
          type: 'number',
          default: 100,
          min: 1,
          max: 10000,
          description: 'Maximum requests per minute'
        },
        response_mode: {
          type: 'select',
          options: ['immediate', 'when_workflow_completes', 'async'],
          default: 'immediate',
          description: 'When to send HTTP response'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 100ms',
      documentation_url: '/docs/triggers/webhook'
    },
    {
      id: 'schedule_trigger',
      name: 'Schedule Trigger',
      description: 'Run workflow on a schedule using cron expressions or intervals',
      category: 'automation',
      complexity: 'simple',
      icon: 'clock',
      color: '#2196F3',
      config: {
        schedule_type: {
          type: 'select',
          options: ['cron', 'interval', 'specific_time'],
          default: 'cron',
          description: 'Type of schedule'
        },
        cron_expression: {
          type: 'string',
          placeholder: '0 9 * * *',
          description: 'Cron expression (e.g., "0 9 * * *" = Every day at 9 AM)'
        },
        interval_value: {
          type: 'number',
          min: 1,
          description: 'Interval value'
        },
        interval_unit: {
          type: 'select',
          options: ['minutes', 'hours', 'days', 'weeks'],
          default: 'hours',
          description: 'Interval unit'
        },
        specific_datetime: {
          type: 'datetime',
          description: 'Run once at this specific date and time'
        },
        timezone: {
          type: 'timezone',
          default: 'UTC',
          description: 'Timezone for schedule'
        },
        enabled: {
          type: 'boolean',
          default: true,
          description: 'Enable/disable this trigger'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 50ms',
      documentation_url: '/docs/triggers/schedule'
    },
    {
      id: 'email_trigger',
      name: 'Email Event Trigger',
      description: 'Trigger on email events (opened, clicked, bounced, replied)',
      category: 'email',
      complexity: 'intermediate',
      icon: 'mail',
      color: '#FF9800',
      config: {
        event_type: {
          type: 'multi_select',
          options: ['opened', 'clicked', 'bounced', 'replied', 'unsubscribed', 'delivered', 'spam_report'],
          description: 'Email events to monitor'
        },
        email_service: {
          type: 'select',
          options: ['sendgrid', 'mailgun', 'postmark', 'amazon_ses', 'mailchimp', 'custom_smtp'],
          required: true,
          description: 'Email service provider'
        },
        filter_criteria: {
          type: 'object',
          description: 'JSON filter for specific emails (e.g., {"campaign_id": "abc123"})'
        },
        batch_processing: {
          type: 'boolean',
          default: true,
          description: 'Process multiple events in batches'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 200ms',
      requires_credentials: true,
      documentation_url: '/docs/triggers/email'
    },
    {
      id: 'database_trigger',
      name: 'Database Change Trigger',
      description: 'Trigger on database changes (insert, update, delete) with CDC support',
      category: 'database',
      complexity: 'advanced',
      icon: 'database',
      color: '#9C27B0',
      config: {
        database_type: {
          type: 'select',
          options: ['postgresql', 'mysql', 'mongodb', 'redis', 'dynamodb', 'firestore'],
          required: true,
          description: 'Database type'
        },
        connection_string: {
          type: 'string',
          required: true,
          placeholder: 'postgresql://user:pass@host:5432/db',
          description: 'Database connection string'
        },
        table_collection: {
          type: 'string',
          required: true,
          placeholder: 'users',
          description: 'Table or collection name'
        },
        operation: {
          type: 'multi_select',
          options: ['insert', 'update', 'delete', 'truncate'],
          description: 'Operations to monitor'
        },
        cdc_method: {
          type: 'select',
          options: ['polling', 'triggers', 'log_based'],
          default: 'polling',
          description: 'Change data capture method'
        },
        polling_interval: {
          type: 'number',
          default: 60,
          min: 5,
          max: 3600,
          description: 'Polling interval in seconds'
        },
        filter_condition: {
          type: 'code_editor',
          language: 'sql',
          placeholder: 'WHERE status = "active"',
          description: 'SQL condition to filter changes'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 500ms',
      requires_credentials: true,
      documentation_url: '/docs/triggers/database'
    },
    {
      id: 'social_media_trigger',
      name: 'Social Media Event',
      description: 'Monitor social media for mentions, comments, messages, and engagement',
      category: 'social',
      complexity: 'intermediate',
      icon: 'share-2',
      color: '#E91E63',
      config: {
        platform: {
          type: 'multi_select',
          options: ['twitter', 'facebook', 'instagram', 'linkedin', 'youtube', 'reddit', 'pinterest'],
          required: true,
          description: 'Social media platforms to monitor'
        },
        event_type: {
          type: 'multi_select',
          options: ['mention', 'comment', 'message', 'follow', 'like', 'share', 'tag'],
          description: 'Event types to track'
        },
        keywords: {
          type: 'array',
          placeholder: 'Add keywords...',
          description: 'Track specific keywords or hashtags'
        },
        accounts_to_monitor: {
          type: 'array',
          placeholder: '@username',
          description: 'Specific accounts to monitor'
        },
        sentiment_filter: {
          type: 'select',
          options: ['all', 'positive', 'neutral', 'negative'],
          default: 'all',
          description: 'Filter by sentiment'
        },
        real_time: {
          type: 'boolean',
          default: true,
          description: 'Enable real-time streaming (vs polling)'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 1s',
      requires_credentials: true,
      documentation_url: '/docs/triggers/social-media'
    },
    {
      id: 'file_system_trigger',
      name: 'File System Watcher',
      description: 'Monitor file system for changes (create, modify, delete)',
      category: 'automation',
      complexity: 'intermediate',
      icon: 'folder',
      color: '#607D8B',
      config: {
        watch_path: {
          type: 'string',
          required: true,
          placeholder: '/path/to/directory',
          description: 'Directory path to monitor'
        },
        events: {
          type: 'multi_select',
          options: ['create', 'modify', 'delete', 'rename'],
          description: 'File system events to watch'
        },
        file_pattern: {
          type: 'string',
          placeholder: '*.pdf',
          description: 'File name pattern (glob)'
        },
        recursive: {
          type: 'boolean',
          default: false,
          description: 'Watch subdirectories'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 100ms',
      documentation_url: '/docs/triggers/file-system'
    }
  ],

  actions: [
    {
      id: 'ai_gpt_analysis',
      name: 'AI/GPT Analysis',
      description: 'Use GPT-4 or Claude for content generation, analysis, and decision making',
      category: 'ai',
      complexity: 'intermediate',
      icon: 'brain',
      color: '#00BCD4',
      config: {
        provider: {
          type: 'select',
          options: ['openai', 'anthropic', 'azure_openai', 'google_palm'],
          default: 'openai',
          required: true,
          description: 'AI provider'
        },
        model: {
          type: 'select',
          options: ['gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo', 'claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
          default: 'gpt-4-turbo',
          description: 'AI model to use'
        },
        prompt: {
          type: 'textarea',
          required: true,
          placeholder: 'Analyze this data and provide insights...',
          description: 'Prompt for the AI'
        },
        system_message: {
          type: 'textarea',
          placeholder: 'You are a helpful assistant...',
          description: 'System message to guide AI behavior'
        },
        max_tokens: {
          type: 'number',
          default: 1000,
          min: 100,
          max: 128000,
          description: 'Maximum tokens in response'
        },
        temperature: {
          type: 'slider',
          default: 0.7,
          min: 0,
          max: 2,
          step: 0.1,
          description: 'Creativity level (0=focused, 2=creative)'
        },
        response_format: {
          type: 'select',
          options: ['text', 'json', 'markdown'],
          default: 'text',
          description: 'Expected response format'
        },
        include_context: {
          type: 'boolean',
          default: true,
          description: 'Include previous workflow data as context'
        },
        streaming: {
          type: 'boolean',
          default: false,
          description: 'Stream response in real-time'
        }
      },
      outputs: 1,
      estimated_execution_time: '2-30s',
      cost_estimate: '₹1 - ₹40 per execution',
      requires_credentials: true,
      documentation_url: '/docs/actions/ai-gpt'
    },
    {
      id: 'send_email',
      name: 'Send Email',
      description: 'Send personalized emails with templates, attachments, and tracking',
      category: 'email',
      complexity: 'simple',
      icon: 'mail',
      color: '#FF5722',
      config: {
        email_service: {
          type: 'select',
          options: ['sendgrid', 'mailgun', 'amazon_ses', 'smtp', 'resend', 'postmark'],
          required: true,
          description: 'Email service provider'
        },
        to: {
          type: 'string',
          required: true,
          placeholder: 'recipient@example.com',
          description: 'Recipient email address'
        },
        cc: {
          type: 'string',
          placeholder: 'cc@example.com',
          description: 'CC recipients (comma-separated)'
        },
        bcc: {
          type: 'string',
          placeholder: 'bcc@example.com',
          description: 'BCC recipients (comma-separated)'
        },
        from: {
          type: 'string',
          required: true,
          placeholder: 'sender@example.com',
          description: 'Sender email address'
        },
        reply_to: {
          type: 'string',
          placeholder: 'reply@example.com',
          description: 'Reply-to address'
        },
        subject: {
          type: 'string',
          required: true,
          placeholder: 'Email subject...',
          description: 'Email subject line'
        },
        template_id: {
          type: 'select',
          description: 'Select email template'
        },
        html_body: {
          type: 'code_editor',
          language: 'html',
          description: 'HTML email body'
        },
        plain_text_body: {
          type: 'textarea',
          description: 'Plain text email body'
        },
        personalization: {
          type: 'object',
          description: 'Dynamic fields like {{name}}, {{company}}'
        },
        attachments: {
          type: 'file_upload',
          multiple: true,
          accept: '*/*',
          description: 'Email attachments'
        },
        track_opens: {
          type: 'boolean',
          default: true,
          description: 'Track when email is opened'
        },
        track_clicks: {
          type: 'boolean',
          default: true,
          description: 'Track link clicks'
        },
        tags: {
          type: 'array',
          description: 'Tags for categorizing emails'
        },
        send_at: {
          type: 'datetime',
          description: 'Schedule email for future sending'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 2s',
      requires_credentials: true,
      documentation_url: '/docs/actions/send-email'
    },
    {
      id: 'update_crm',
      name: 'Update CRM',
      description: 'Create, update, or delete CRM records (contacts, deals, companies)',
      category: 'crm',
      complexity: 'simple',
      icon: 'users',
      color: '#3F51B5',
      config: {
        crm_system: {
          type: 'select',
          options: ['salesforce', 'hubspot', 'pipedrive', 'zoho', 'monday', 'airtable', 'custom_api'],
          required: true,
          description: 'CRM system'
        },
        operation: {
          type: 'select',
          options: ['create', 'update', 'upsert', 'delete', 'search'],
          default: 'upsert',
          description: 'CRM operation'
        },
        record_type: {
          type: 'select',
          options: ['contact', 'lead', 'deal', 'company', 'ticket', 'custom_object'],
          required: true,
          description: 'Type of record'
        },
        fields: {
          type: 'object',
          required: true,
          description: 'Field mappings (e.g., {"email": "{{email}}", "name": "{{name}}"})'
        },
        match_field: {
          type: 'string',
          placeholder: 'email',
          description: 'Field to match for upsert operations'
        },
        deduplicate: {
          type: 'boolean',
          default: true,
          description: 'Check for duplicates before creating'
        },
        trigger_workflows: {
          type: 'boolean',
          default: false,
          description: 'Trigger CRM automation workflows'
        },
        assign_to: {
          type: 'string',
          description: 'Assign record to user (user ID or email)'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 1s',
      requires_credentials: true,
      documentation_url: '/docs/actions/update-crm'
    },
    {
      id: 'post_social_media',
      name: 'Post to Social Media',
      description: 'Post content to multiple social platforms with scheduling and analytics',
      category: 'social',
      complexity: 'intermediate',
      icon: 'share-2',
      color: '#FF4081',
      config: {
        platforms: {
          type: 'multi_select',
          options: ['twitter', 'facebook', 'instagram', 'linkedin', 'youtube', 'pinterest', 'reddit'],
          required: true,
          description: 'Platforms to post to'
        },
        content: {
          type: 'textarea',
          required: true,
          maxLength: 5000,
          placeholder: 'Post content...',
          description: 'Post text content'
        },
        media: {
          type: 'file_upload',
          accept: 'image/*,video/*',
          multiple: true,
          description: 'Images or videos to attach'
        },
        media_urls: {
          type: 'array',
          description: 'URLs of media to attach'
        },
        schedule_time: {
          type: 'datetime',
          description: 'Schedule post for future (leave empty for immediate)'
        },
        hashtags: {
          type: 'array',
          placeholder: '#marketing',
          description: 'Hashtags to include'
        },
        mention_users: {
          type: 'array',
          placeholder: '@username',
          description: 'Users to mention'
        },
        location: {
          type: 'string',
          placeholder: 'New York, NY',
          description: 'Location tag'
        },
        link_preview: {
          type: 'boolean',
          default: true,
          description: 'Generate link preview'
        },
        first_comment: {
          type: 'textarea',
          description: 'First comment to post (Instagram, Facebook)'
        },
        target_audience: {
          type: 'object',
          description: 'Audience targeting options'
        }
      },
      outputs: 1,
      estimated_execution_time: '2-10s',
      requires_credentials: true,
      documentation_url: '/docs/actions/social-post'
    },
    {
      id: 'database_operation',
      name: 'Database Operation',
      description: 'Execute database queries (SELECT, INSERT, UPDATE, DELETE, transactions)',
      category: 'database',
      complexity: 'advanced',
      icon: 'database',
      color: '#607D8B',
      config: {
        database_type: {
          type: 'select',
          options: ['postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb', 'firestore'],
          required: true,
          description: 'Database type'
        },
        connection_string: {
          type: 'string',
          required: true,
          placeholder: 'postgresql://user:pass@host:5432/db',
          description: 'Database connection string'
        },
        operation: {
          type: 'select',
          options: ['select', 'insert', 'update', 'delete', 'aggregate', 'raw_query', 'transaction'],
          default: 'select',
          description: 'Database operation'
        },
        query: {
          type: 'code_editor',
          language: 'sql',
          required: true,
          placeholder: 'SELECT * FROM users WHERE...',
          description: 'SQL/NoSQL query'
        },
        parameters: {
          type: 'object',
          description: 'Query parameters for prepared statements'
        },
        transaction: {
          type: 'boolean',
          default: false,
          description: 'Wrap in database transaction'
        },
        batch_size: {
          type: 'number',
          default: 100,
          min: 1,
          max: 10000,
          description: 'Process results in batches'
        },
        timeout: {
          type: 'number',
          default: 30000,
          min: 1000,
          max: 300000,
          description: 'Query timeout (milliseconds)'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 5s',
      requires_credentials: true,
      documentation_url: '/docs/actions/database'
    },
    {
      id: 'http_request',
      name: 'HTTP Request',
      description: 'Make HTTP requests to external APIs with authentication and retry logic',
      category: 'integration',
      complexity: 'intermediate',
      icon: 'globe',
      color: '#009688',
      config: {
        method: {
          type: 'select',
          options: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
          default: 'GET',
          description: 'HTTP method'
        },
        url: {
          type: 'string',
          required: true,
          placeholder: 'https://api.example.com/endpoint',
          description: 'Request URL'
        },
        headers: {
          type: 'object',
          description: 'HTTP headers (e.g., {"Content-Type": "application/json"})'
        },
        query_parameters: {
          type: 'object',
          description: 'URL query parameters'
        },
        body: {
          type: 'code_editor',
          language: 'json',
          description: 'Request body (for POST, PUT, PATCH)'
        },
        authentication: {
          type: 'select',
          options: ['none', 'basic', 'bearer', 'api_key', 'oauth2', 'digest'],
          default: 'none',
          description: 'Authentication method'
        },
        api_key_header: {
          type: 'string',
          placeholder: 'X-API-Key',
          description: 'API key header name'
        },
        api_key_value: {
          type: 'string',
          description: 'API key value'
        },
        timeout: {
          type: 'number',
          default: 10000,
          min: 1000,
          max: 300000,
          description: 'Request timeout (milliseconds)'
        },
        retry_on_failure: {
          type: 'boolean',
          default: true,
          description: 'Retry failed requests'
        },
        max_retries: {
          type: 'number',
          default: 3,
          min: 0,
          max: 10,
          description: 'Maximum retry attempts'
        },
        retry_delay: {
          type: 'number',
          default: 2000,
          min: 100,
          max: 30000,
          description: 'Delay between retries (milliseconds)'
        },
        follow_redirects: {
          type: 'boolean',
          default: true,
          description: 'Follow HTTP redirects'
        },
        validate_ssl: {
          type: 'boolean',
          default: true,
          description: 'Validate SSL certificates'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 10s',
      documentation_url: '/docs/actions/http-request'
    },
    {
      id: 'slack_notification',
      name: 'Slack Notification',
      description: 'Send formatted messages to Slack channels with mentions and attachments',
      category: 'notification',
      complexity: 'simple',
      icon: 'message-square',
      color: '#4A154B',
      config: {
        workspace: {
          type: 'select',
          required: true,
          description: 'Select Slack workspace'
        },
        channel: {
          type: 'select',
          required: true,
          description: 'Select Slack channel or user'
        },
        message: {
          type: 'textarea',
          required: true,
          placeholder: 'Message text...',
          description: 'Message content'
        },
        format: {
          type: 'select',
          options: ['plain', 'markdown', 'blocks'],
          default: 'markdown',
          description: 'Message format'
        },
        blocks: {
          type: 'code_editor',
          language: 'json',
          description: 'Slack Block Kit JSON'
        },
        mention_users: {
          type: 'array',
          placeholder: '@username',
          description: 'Users to mention (@user or @channel)'
        },
        thread_ts: {
          type: 'string',
          description: 'Reply to specific thread (thread timestamp)'
        },
        attachments: {
          type: 'object',
          description: 'Message attachments (legacy format)'
        },
        emoji_icon: {
          type: 'string',
          placeholder: ':rocket:',
          description: 'Bot emoji icon'
        },
        username: {
          type: 'string',
          placeholder: 'Workflow Bot',
          description: 'Bot display name'
        },
        unfurl_links: {
          type: 'boolean',
          default: true,
          description: 'Show link previews'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 1s',
      requires_credentials: true,
      documentation_url: '/docs/actions/slack'
    },
    {
      id: 'data_transformation',
      name: 'Data Transformation',
      description: 'Transform data using JavaScript, Python, or JSONata expressions',
      category: 'data',
      complexity: 'advanced',
      icon: 'code',
      color: '#795548',
      config: {
        language: {
          type: 'select',
          options: ['javascript', 'python', 'jsonata'],
          default: 'javascript',
          description: 'Transformation language'
        },
        code: {
          type: 'code_editor',
          required: true,
          description: 'Transformation code'
        },
        input_schema: {
          type: 'object',
          description: 'Expected input structure (for validation)'
        },
        output_schema: {
          type: 'object',
          description: 'Expected output structure (for validation)'
        },
        libraries: {
          type: 'array',
          description: 'External libraries to import (for Python)'
        },
        timeout: {
          type: 'number',
          default: 30000,
          min: 1000,
          max: 300000,
          description: 'Execution timeout (milliseconds)'
        },
        sandbox: {
          type: 'boolean',
          default: true,
          description: 'Run code in isolated sandbox'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 5s',
      documentation_url: '/docs/actions/data-transformation'
    },
    {
      id: 'file_operation',
      name: 'File Operation',
      description: 'Read, write, move, copy, or delete files with cloud storage support',
      category: 'utility',
      complexity: 'intermediate',
      icon: 'file',
      color: '#795548',
      config: {
        operation: {
          type: 'select',
          options: ['read', 'write', 'append', 'copy', 'move', 'delete', 'list'],
          required: true,
          description: 'File operation'
        },
        storage_type: {
          type: 'select',
          options: ['local', 's3', 'azure_blob', 'google_cloud', 'dropbox', 'onedrive', 'ftp', 'sftp'],
          default: 'local',
          description: 'Storage location'
        },
        file_path: {
          type: 'string',
          required: true,
          placeholder: '/path/to/file.txt',
          description: 'File path'
        },
        content: {
          type: 'textarea',
          description: 'File content (for write/append)'
        },
        encoding: {
          type: 'select',
          options: ['utf8', 'ascii', 'base64', 'binary'],
          default: 'utf8',
          description: 'File encoding'
        },
        destination_path: {
          type: 'string',
          description: 'Destination path (for copy/move)'
        },
        overwrite: {
          type: 'boolean',
          default: false,
          description: 'Overwrite existing files'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 2s',
      documentation_url: '/docs/actions/file-operation'
    }
  ],

  logic: [
    {
      id: 'condition',
      name: 'Conditional Branch',
      description: 'Branch workflow based on if/else conditions with AND/OR logic',
      category: 'logic',
      complexity: 'simple',
      icon: 'git-branch',
      color: '#8BC34A',
      config: {
        conditions: {
          type: 'condition_builder',
          description: 'Add multiple conditions with AND/OR logic'
        },
        match_type: {
          type: 'select',
          options: ['all', 'any'],
          default: 'all',
          description: 'Match all conditions (AND) or any (OR)'
        },
        continue_on_false: {
          type: 'boolean',
          default: true,
          description: 'Continue workflow even when false'
        }
      },
      outputs: 2,
      output_names: ['True', 'False'],
      estimated_execution_time: '< 10ms',
      documentation_url: '/docs/logic/condition'
    },
    {
      id: 'switch',
      name: 'Switch',
      description: 'Route to different paths based on value (like switch/case)',
      category: 'logic',
      complexity: 'simple',
      icon: 'shuffle',
      color: '#CDDC39',
      config: {
        expression: {
          type: 'string',
          required: true,
          placeholder: '{{$json.status}}',
          description: 'Value to evaluate'
        },
        cases: {
          type: 'array',
          description: 'Case values and route names'
        },
        default_output: {
          type: 'boolean',
          default: true,
          description: 'Include default/fallback output'
        },
        mode: {
          type: 'select',
          options: ['exact_match', 'regex', 'contains'],
          default: 'exact_match',
          description: 'Matching mode'
        }
      },
      outputs: 'dynamic',
      estimated_execution_time: '< 10ms',
      documentation_url: '/docs/logic/switch'
    },
    {
      id: 'loop',
      name: 'Loop',
      description: 'Iterate over array items or repeat actions N times',
      category: 'logic',
      complexity: 'intermediate',
      icon: 'repeat',
      color: '#FFC107',
      config: {
        loop_type: {
          type: 'select',
          options: ['for_each', 'while', 'do_while', 'count'],
          default: 'for_each',
          description: 'Type of loop'
        },
        data_source: {
          type: 'string',
          placeholder: '{{$json.items}}',
          description: 'Array to iterate over'
        },
        condition: {
          type: 'string',
          placeholder: '{{$json.count}} < 10',
          description: 'Loop condition (for while loops)'
        },
        count: {
          type: 'number',
          min: 1,
          max: 10000,
          description: 'Number of iterations (for count loop)'
        },
        max_iterations: {
          type: 'number',
          default: 100,
          min: 1,
          max: 10000,
          description: 'Maximum iterations (safety limit)'
        },
        batch_size: {
          type: 'number',
          default: 1,
          min: 1,
          max: 1000,
          description: 'Process items in batches'
        },
        continue_on_error: {
          type: 'boolean',
          default: true,
          description: 'Continue loop if an item fails'
        },
        parallel_processing: {
          type: 'boolean',
          default: false,
          description: 'Process items in parallel'
        },
        max_concurrency: {
          type: 'number',
          default: 5,
          min: 1,
          max: 50,
          description: 'Max parallel operations'
        }
      },
      outputs: 2,
      output_names: ['Each Iteration', 'Loop Complete'],
      estimated_execution_time: 'Variable',
      documentation_url: '/docs/logic/loop'
    },
    {
      id: 'delay',
      name: 'Delay/Wait',
      description: 'Pause workflow execution for specified time or until condition is met',
      category: 'logic',
      complexity: 'simple',
      icon: 'clock',
      color: '#00BCD4',
      config: {
        delay_type: {
          type: 'select',
          options: ['fixed_duration', 'until_datetime', 'until_condition', 'business_hours'],
          default: 'fixed_duration',
          description: 'Type of delay'
        },
        duration: {
          type: 'number',
          min: 1,
          description: 'Duration value'
        },
        unit: {
          type: 'select',
          options: ['milliseconds', 'seconds', 'minutes', 'hours', 'days'],
          default: 'minutes',
          description: 'Duration unit'
        },
        datetime: {
          type: 'datetime',
          description: 'Wait until this specific time'
        },
        condition: {
          type: 'string',
          placeholder: '{{$json.ready}} === true',
          description: 'Wait until condition is true'
        },
        max_wait_time: {
          type: 'number',
          default: 3600000,
          description: 'Maximum wait time (milliseconds)'
        },
        business_hours: {
          type: 'object',
          description: 'Business hours configuration (timezone, start, end)'
        }
      },
      outputs: 1,
      estimated_execution_time: 'Variable',
      documentation_url: '/docs/logic/delay'
    },
    {
      id: 'merge',
      name: 'Merge',
      description: 'Merge data from multiple branches into a single output',
      category: 'data',
      complexity: 'intermediate',
      icon: 'git-merge',
      color: '#03A9F4',
      config: {
        merge_mode: {
          type: 'select',
          options: ['append', 'combine', 'wait_all', 'first_complete', 'latest'],
          default: 'append',
          description: 'How to merge data'
        },
        input_count: {
          type: 'number',
          default: 2,
          min: 2,
          max: 10,
          description: 'Number of inputs to merge'
        },
        deduplicate: {
          type: 'boolean',
          default: false,
          description: 'Remove duplicate items'
        },
        merge_key: {
          type: 'string',
          placeholder: 'id',
          description: 'Key for combining objects (for combine mode)'
        },
        timeout: {
          type: 'number',
          default: 60000,
          description: 'Wait timeout for all branches (milliseconds)'
        }
      },
      inputs: 'dynamic',
      outputs: 1,
      estimated_execution_time: '< 50ms',
      documentation_url: '/docs/logic/merge'
    },
    {
      id: 'split',
      name: 'Split',
      description: 'Split data into multiple outputs or batches for parallel processing',
      category: 'data',
      complexity: 'intermediate',
      icon: 'scissors',
      color: '#FF9800',
      config: {
        split_mode: {
          type: 'select',
          options: ['by_count', 'by_field', 'by_batch_size', 'random', 'round_robin', 'percentage'],
          default: 'by_count',
          description: 'How to split data'
        },
        output_count: {
          type: 'number',
          default: 2,
          min: 2,
          max: 10,
          description: 'Number of output branches'
        },
        batch_size: {
          type: 'number',
          min: 1,
          description: 'Items per batch'
        },
        split_field: {
          type: 'string',
          placeholder: 'category',
          description: 'Field to split by'
        },
        percentages: {
          type: 'array',
          description: 'Split percentages (must sum to 100)'
        }
      },
      outputs: 'dynamic',
      estimated_execution_time: '< 50ms',
      documentation_url: '/docs/logic/split'
    },
    {
      id: 'error_handler',
      name: 'Error Handler',
      description: 'Handle errors with retry logic, fallback values, and alerting',
      category: 'logic',
      complexity: 'advanced',
      icon: 'alert-triangle',
      color: '#F44336',
      config: {
        error_action: {
          type: 'select',
          options: ['retry', 'fallback', 'ignore', 'stop_workflow', 'alert', 'custom_handler'],
          default: 'retry',
          description: 'Action to take on error'
        },
        retry_count: {
          type: 'number',
          default: 3,
          min: 0,
          max: 10,
          description: 'Number of retry attempts'
        },
        retry_delay: {
          type: 'number',
          default: 2000,
          min: 100,
          max: 60000,
          description: 'Delay between retries (milliseconds)'
        },
        exponential_backoff: {
          type: 'boolean',
          default: true,
          description: 'Use exponential backoff for retries'
        },
        fallback_value: {
          type: 'any',
          description: 'Return this value on error'
        },
        alert_channels: {
          type: 'multi_select',
          options: ['email', 'slack', 'webhook', 'sms'],
          description: 'Alert channels for errors'
        },
        error_filter: {
          type: 'array',
          description: 'Only handle specific error codes/types'
        },
        log_errors: {
          type: 'boolean',
          default: true,
          description: 'Log errors to database/file'
        }
      },
      outputs: 2,
      output_names: ['Success', 'Error'],
      estimated_execution_time: 'Variable',
      documentation_url: '/docs/logic/error-handler'
    }
  ],

  utilities: [
    {
      id: 'set_variable',
      name: 'Set Variable',
      description: 'Set or update workflow variables for use in later steps',
      category: 'utility',
      complexity: 'simple',
      icon: 'edit-3',
      color: '#9E9E9E',
      config: {
        variables: {
          type: 'key_value_pairs',
          description: 'Variable name and value pairs'
        },
        scope: {
          type: 'select',
          options: ['workflow', 'global', 'session'],
          default: 'workflow',
          description: 'Variable scope'
        },
        data_type: {
          type: 'select',
          options: ['auto', 'string', 'number', 'boolean', 'object', 'array'],
          default: 'auto',
          description: 'Force specific data type'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 10ms',
      documentation_url: '/docs/utilities/set-variable'
    },
    {
      id: 'function',
      name: 'Custom Function',
      description: 'Execute custom JavaScript or Python code with full control',
      category: 'utility',
      complexity: 'advanced',
      icon: 'code',
      color: '#607D8B',
      config: {
        language: {
          type: 'select',
          options: ['javascript', 'python'],
          default: 'javascript',
          description: 'Programming language'
        },
        code: {
          type: 'code_editor',
          required: true,
          description: 'Custom code to execute'
        },
        timeout: {
          type: 'number',
          default: 30000,
          min: 1000,
          max: 300000,
          description: 'Execution timeout (milliseconds)'
        },
        allow_network: {
          type: 'boolean',
          default: false,
          description: 'Allow network requests from code'
        },
        libraries: {
          type: 'array',
          description: 'External libraries/packages to include'
        }
      },
      outputs: 1,
      estimated_execution_time: 'Variable',
      documentation_url: '/docs/utilities/function'
    },
    {
      id: 'filter',
      name: 'Filter',
      description: 'Filter array items based on conditions, keeping matching or non-matching items',
      category: 'data',
      complexity: 'simple',
      icon: 'filter',
      color: '#9C27B0',
      config: {
        conditions: {
          type: 'condition_builder',
          description: 'Filter conditions'
        },
        keep_items: {
          type: 'select',
          options: ['matching', 'non_matching'],
          default: 'matching',
          description: 'Keep matching or non-matching items'
        },
        limit: {
          type: 'number',
          min: 1,
          description: 'Maximum items to return'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 50ms',
      documentation_url: '/docs/utilities/filter'
    },
    {
      id: 'aggregate',
      name: 'Aggregate',
      description: 'Aggregate data with sum, average, count, min, max, and grouping',
      category: 'data',
      complexity: 'intermediate',
      icon: 'bar-chart-2',
      color: '#FF5722',
      config: {
        aggregations: {
          type: 'array',
          description: 'Aggregation operations (field, operation pairs)'
        },
        group_by: {
          type: 'array',
          description: 'Fields to group by'
        },
        having: {
          type: 'condition_builder',
          description: 'Filter aggregated results'
        },
        sort_by: {
          type: 'object',
          description: 'Sort results by field and direction'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 100ms',
      documentation_url: '/docs/utilities/aggregate'
    },
    {
      id: 'sort',
      name: 'Sort',
      description: 'Sort array items by one or more fields',
      category: 'data',
      complexity: 'simple',
      icon: 'arrow-up-down',
      color: '#00BCD4',
      config: {
        sort_fields: {
          type: 'array',
          required: true,
          description: 'Fields to sort by (with direction)'
        },
        default_direction: {
          type: 'select',
          options: ['asc', 'desc'],
          default: 'asc',
          description: 'Default sort direction'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 50ms',
      documentation_url: '/docs/utilities/sort'
    },
    {
      id: 'deduplicate',
      name: 'Deduplicate',
      description: 'Remove duplicate items from array based on key field',
      category: 'data',
      complexity: 'simple',
      icon: 'copy',
      color: '#FF9800',
      config: {
        unique_key: {
          type: 'string',
          required: true,
          placeholder: 'id',
          description: 'Field to check for uniqueness'
        },
        keep: {
          type: 'select',
          options: ['first', 'last'],
          default: 'first',
          description: 'Which duplicate to keep'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 50ms',
      documentation_url: '/docs/utilities/deduplicate'
    }
  ],

  integrations: [
    {
      id: 'zapier_webhook',
      name: 'Zapier Integration',
      description: 'Trigger Zapier zaps or receive data from Zapier',
      category: 'integration',
      complexity: 'simple',
      icon: 'zap',
      color: '#FF4A00',
      config: {
        webhook_url: {
          type: 'string',
          required: true,
          placeholder: 'https://hooks.zapier.com/hooks/catch/...',
          description: 'Zapier webhook URL'
        },
        data: {
          type: 'object',
          description: 'Data to send to Zapier'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 2s',
      documentation_url: '/docs/integrations/zapier'
    },
    {
      id: 'google_sheets',
      name: 'Google Sheets',
      description: 'Read from or write to Google Sheets',
      category: 'integration',
      complexity: 'intermediate',
      icon: 'table',
      color: '#34A853',
      config: {
        operation: {
          type: 'select',
          options: ['read', 'append', 'update', 'delete', 'clear'],
          required: true,
          description: 'Spreadsheet operation'
        },
        spreadsheet_id: {
          type: 'string',
          required: true,
          description: 'Google Sheets ID'
        },
        sheet_name: {
          type: 'string',
          required: true,
          placeholder: 'Sheet1',
          description: 'Sheet name'
        },
        range: {
          type: 'string',
          placeholder: 'A1:Z100',
          description: 'Cell range'
        },
        data: {
          type: 'array',
          description: 'Data to write (array of arrays)'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 3s',
      requires_credentials: true,
      documentation_url: '/docs/integrations/google-sheets'
    },
    {
      id: 'airtable',
      name: 'Airtable',
      description: 'Create, read, update, or delete Airtable records',
      category: 'integration',
      complexity: 'simple',
      icon: 'grid',
      color: '#18BFFF',
      config: {
        operation: {
          type: 'select',
          options: ['create', 'read', 'update', 'delete', 'list'],
          required: true,
          description: 'Airtable operation'
        },
        base_id: {
          type: 'string',
          required: true,
          description: 'Airtable base ID'
        },
        table_name: {
          type: 'string',
          required: true,
          description: 'Table name'
        },
        fields: {
          type: 'object',
          description: 'Record fields'
        },
        filter_formula: {
          type: 'string',
          description: 'Airtable formula to filter records'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 2s',
      requires_credentials: true,
      documentation_url: '/docs/integrations/airtable'
    },
    {
      id: 'stripe',
      name: 'Stripe Payment',
      description: 'Process payments, create customers, and manage subscriptions',
      category: 'integration',
      complexity: 'intermediate',
      icon: 'credit-card',
      color: '#635BFF',
      config: {
        operation: {
          type: 'select',
          options: ['create_payment', 'create_customer', 'create_subscription', 'retrieve_payment', 'refund'],
          required: true,
          description: 'Stripe operation'
        },
        amount: {
          type: 'number',
          min: 0,
          description: 'Payment amount (in cents)'
        },
        currency: {
          type: 'select',
          options: ['usd', 'eur', 'gbp', 'cad', 'aud'],
          default: 'usd',
          description: 'Currency'
        },
        customer_email: {
          type: 'string',
          description: 'Customer email'
        },
        description: {
          type: 'string',
          description: 'Payment description'
        },
        metadata: {
          type: 'object',
          description: 'Additional metadata'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 2s',
      requires_credentials: true,
      documentation_url: '/docs/integrations/stripe'
    },
    {
      id: 'twilio',
      name: 'Twilio SMS',
      description: 'Send SMS messages via Twilio',
      category: 'integration',
      complexity: 'simple',
      icon: 'message-circle',
      color: '#F22F46',
      config: {
        operation: {
          type: 'select',
          options: ['send_sms', 'send_mms', 'make_call'],
          default: 'send_sms',
          description: 'Twilio operation'
        },
        to: {
          type: 'string',
          required: true,
          placeholder: '+1234567890',
          description: 'Recipient phone number'
        },
        from: {
          type: 'string',
          required: true,
          description: 'Your Twilio phone number'
        },
        message: {
          type: 'textarea',
          required: true,
          maxLength: 1600,
          description: 'SMS message body'
        },
        media_url: {
          type: 'string',
          description: 'Media URL (for MMS)'
        }
      },
      outputs: 1,
      estimated_execution_time: '< 2s',
      requires_credentials: true,
      documentation_url: '/docs/integrations/twilio'
    }
  ]
};

export default WORKFLOW_COMPONENT_LIBRARY;
