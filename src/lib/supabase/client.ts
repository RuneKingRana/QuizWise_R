import { createBrowserClient } from '@supabase/ssr';
import { Database } from '@/lib/types';
import { createMockSupabaseClient, isSupabaseConfigured, MOCK_SESSION_COOKIE } from '@/lib/supabase/mock';

function getBrowserCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function setBrowserCookie(name: string, value: string | null) {
  if (typeof document === 'undefined') return;
  const isHttps = window.location.protocol === 'https:';
  const attrs = isHttps
    ? '; Path=/; SameSite=None; Secure; Partitioned'
    : '; Path=/; SameSite=Lax';
  if (value === null) {
    document.cookie = `${name}=; Max-Age=0${attrs}`;
  } else {
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${60 * 60 * 24 * 7}${attrs}`;
  }
}

export function createClient() {
  if (!isSupabaseConfigured()) {
    return createMockSupabaseClient({
      getSessionUserId: () => getBrowserCookie(MOCK_SESSION_COOKIE),
      setSessionUserId: (userId) => setBrowserCookie(MOCK_SESSION_COOKIE, userId),
    });
  }

  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
    {
      cookieOptions: {
        sameSite: isHttps ? 'none' : 'lax',
        secure: isHttps,
        ...(isHttps ? { partitioned: true } : {}),
      } as any,
    }
  );
}
