import { createServerClient } from '@supabase/ssr';
import { cookies, headers } from 'next/headers';
import { Database } from '@/lib/types';
import { createMockSupabaseClient, isSupabaseConfigured, MOCK_SESSION_COOKIE } from '@/lib/supabase/mock';
import { isHttpsFromHeaders, withIframeCookieOptions } from '@/lib/supabase/cookie-options';

async function detectHttps(): Promise<boolean> {
  try {
    const hdrs = await headers();
    return isHttpsFromHeaders(hdrs);
  } catch {
    return false;
  }
}

export function createClient() {
  if (!isSupabaseConfigured()) {
    return createMockSupabaseClient({
      async getSessionUserId() {
        try {
          const cookieStore = await cookies();
          return cookieStore.get(MOCK_SESSION_COOKIE)?.value ?? null;
        } catch {
          return null;
        }
      },
      async setSessionUserId(userId) {
        try {
          const cookieStore = await cookies();
          const isHttps = await detectHttps();
          if (userId === null) {
            cookieStore.delete(MOCK_SESSION_COOKIE);
          } else {
            cookieStore.set(
              MOCK_SESSION_COOKIE,
              userId,
              withIframeCookieOptions(
                {
                  httpOnly: false,
                  path: '/',
                  maxAge: 60 * 60 * 24 * 7,
                },
                isHttps
              ) as any
            );
          }
        } catch {
          // Called from a Server Component where cookies cannot be mutated
        }
      },
    });
  }

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
    {
      cookies: {
        async getAll() {
          const cookieStore = await cookies();
          return cookieStore.getAll();
        },
        async setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          try {
            const cookieStore = await cookies();
            const isHttps = await detectHttps();
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, withIframeCookieOptions(options, isHttps) as any);
            });
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  );
}
