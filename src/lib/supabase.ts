/**
 * ==================================================================================
 * Supabase Client - Communication Hub Real-Time Features
 * ==================================================================================
 *
 * This file provides the Supabase client for REAL-TIME features only.
 *
 * WHAT USES THIS:
 * - Communication Hub (chat, meetings, check-ins)
 * - Real-time notifications
 * - Portal webhooks
 *
 * WHAT SHOULD NOT USE THIS (use backend API instead):
 * - User authentication → /api/auth/*
 * - User profiles → /api/users/*
 * - Email marketing → /api/email/*
 * - Reports → /api/reports/*
 * - All other business data → Backend API (MongoDB)
 *
 * Architecture: Hybrid MongoDB + Supabase (2025-12-24)
 *
 * ==================================================================================
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

/** Check if Supabase is properly configured */
export const isSupabaseConfigured = !!(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-url') &&
  !supabaseAnonKey.includes('your-anon-key')
);

// Use placeholder values if not configured to prevent createClient from failing
const effectiveUrl = isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co'
const effectiveKey = isSupabaseConfigured ? supabaseAnonKey : 'placeholder-key'

/** Supabase client for Communication Hub real-time features */
export const supabase = createClient(effectiveUrl, effectiveKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    storageKey: 'iverton-auth-token',
    storage: {
      getItem: (key: string) => {
        if (typeof window === 'undefined') return null;
        return window.localStorage.getItem(key);
      },
      setItem: (key: string, value: string) => {
        if (typeof window === 'undefined') return;
        window.localStorage.setItem(key, value);
      },
      removeItem: (key: string) => {
        if (typeof window === 'undefined') return;
        window.localStorage.removeItem(key);
      },
    },
  },
})

// Database types (extend as needed)
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          full_name: string | null;
          company: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          full_name?: string | null;
          company?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          full_name?: string | null;
          company?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}