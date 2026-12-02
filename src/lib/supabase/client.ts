import { createClient as createBrowserClient } from '@supabase/supabase-js';
import { Database } from '@/lib/types';

// Browser supabase client configured to persist session in localStorage and auto-refresh tokens.
// This mirrors the working project (Invoizo) and helps sessions survive redirects from Supabase verify.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
        persistSession: true,
        autoRefreshToken: true,
      },
    }
  );
}
