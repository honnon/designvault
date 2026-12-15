import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.generated';
import { getSupabaseConfig } from './supabase-rest';

// Hosted projects using Supabase's default email template cannot include a
// token hash on the free tier. The implicit confirmation link works across
// devices; the callback page immediately exchanges its fragment for cookies.
export function createSupabaseSignupClient() {
  const config = getSupabaseConfig();
  if (!config) throw new Error('Supabase is not configured.');
  return createClient<Database>(config.url, config.publishableKey, {
    auth: {
      flowType: 'implicit',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
