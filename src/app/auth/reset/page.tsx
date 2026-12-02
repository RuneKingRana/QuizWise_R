import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

// Server-side token exchange: if the incoming request has `?token=<recovery_token>` (some email clients
// preserve query params but strip fragments), or the Referer header contains the token (supabase verify
// flow often leaves token on their verify URL), exchange it here and redirect to
// `/auth/reset?access_token=...&refresh_token=...` so the client can set the session.

export default async function ResetPage({ searchParams }: { searchParams?: { token?: string; access_token?: string; refresh_token?: string } }) {
  const token = searchParams?.token;
  const accessToken = searchParams?.access_token;
  const refreshToken = searchParams?.refresh_token;

  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Helper: do exchange and redirect if successful
  const tryExchangeAndRedirect = async (recoveryToken: string) => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
    try {
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=recovery`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ recovery_token: recoveryToken }),
      });

      if (!resp.ok) return false;
      const json = await resp.json();
      const at = json?.access_token;
      const rt = json?.refresh_token;
      if (at && rt) {
        redirect(`/auth/reset?access_token=${encodeURIComponent(at)}&refresh_token=${encodeURIComponent(rt)}`);
        return true;
      }
    } catch (e) {
      // ignore
    }
    return false;
  };

  // Attempt server-side exchange if token present in query
  if (token && !(accessToken && refreshToken)) {
    const ok = await tryExchangeAndRedirect(token);
    if (ok) return null; // redirect already performed
  }

  // If no token in query, try to parse referer header for a token (supabase verify link visits supabase domain with token)
  try {
    const hdrs = await headers();
    const referer = hdrs.get('referer') || hdrs.get('referrer');
    if (referer) {
      try {
        const refUrl = new URL(referer);
        const rt = refUrl.searchParams.get('token') || refUrl.searchParams.get('access_token');
        if (rt && !(accessToken && refreshToken)) {
          const ok = await tryExchangeAndRedirect(rt);
          if (ok) return null;
        }
      } catch (e) {
        // ignore
      }
    }
  } catch (e) {
    // ignore
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:flex items-center justify-center bg-gradient-to-br from-emerald-600 via-teal-500 to-cyan-500 text-white p-12">
        <div className="max-w-md text-center">
          <h1 className="text-4xl font-extrabold mb-4">Reset your password</h1>
          <p className="text-lg opacity-90 mb-6">Enter a new secure password for your account.</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center">
            <div className="text-center">
              <div className="text-3xl font-extrabold">Quizwise</div>
              <p className="text-sm text-muted-foreground">Update password</p>
            </div>
          </div>

          <ResetPasswordForm />
        </div>
      </div>
    </div>
  );
}
