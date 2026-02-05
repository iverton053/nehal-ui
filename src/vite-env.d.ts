/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Core API
  readonly VITE_API_URL: string
  readonly VITE_API_BASE_URL: string
  readonly VITE_BACKEND_URL: string
  readonly VITE_DEV_MODE: string

  // WebSocket
  readonly VITE_WS_URL: string
  readonly VITE_WEBSOCKET_URL: string

  // App URL
  readonly VITE_APP_URL: string
  readonly VITE_PORTAL_BASE_DOMAIN: string

  // Supabase (legacy)
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string

  // N8N Integration
  readonly VITE_N8N_URL: string
  readonly VITE_N8N_WEBHOOK_URL: string
  readonly VITE_N8N_LANDING_PAGE_COPY_URL: string

  // OpenAI / AI Services
  readonly VITE_OPENAI_API_KEY: string
  readonly VITE_DALLE_API_KEY: string
  readonly VITE_ELEVENLABS_API_KEY: string

  // Email Services
  readonly VITE_RESEND_API_KEY: string
  readonly VITE_SENDGRID_API_KEY: string

  // Google Services
  readonly VITE_GOOGLE_ANALYTICS_ID: string
  readonly VITE_GOOGLE_SEARCH_CONSOLE_KEY: string
  readonly VITE_GOOGLE_PAGESPEED_API_KEY: string

  // SEO Services
  readonly VITE_SERPAPI_KEY: string
  readonly VITE_MOZ_ACCESS_ID: string
  readonly VITE_MOZ_SECRET_KEY: string

  // Social Media
  readonly VITE_FACEBOOK_APP_ID: string
  readonly VITE_TWITTER_API_KEY: string
  readonly VITE_LINKEDIN_CLIENT_ID: string

  // Feature Flags
  readonly VITE_ENABLE_REALTIME: string
  readonly VITE_ENABLE_AUDIT_LOGGING: string
  readonly VITE_ENABLE_OFFLINE: string
  readonly VITE_ENABLE_BETA: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
