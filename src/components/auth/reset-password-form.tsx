'use client';

import { useState, useEffect } from 'react';
import { createClient as createBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff } from 'lucide-react';

export function ResetPasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Parse tokens from URL hash and search params and set session if present.
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace('#', '?'));
    const access_token = hashParams.get('access_token') || params.get('access_token');
    const refresh_token = hashParams.get('refresh_token') || params.get('refresh_token');

    if (access_token && refresh_token) {
      const supabase = createBrowserClient();
      supabase.auth
        .setSession({ access_token, refresh_token })
        .then(() => {
          // remove tokens from URL for security
          try {
            const url = new URL(window.location.href);
            url.hash = '';
            url.searchParams.delete('access_token');
            url.searchParams.delete('refresh_token');
            window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
          } catch (e) {
            // ignore
          }
        })
        .catch(() => {
          // ignore
        });
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }

    setIsLoading(true);
    const supabase = createBrowserClient();
    const { data, error } = await supabase.auth.updateUser({ password });
    setIsLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setMessage('Password updated. Redirecting to dashboard...');
      setTimeout(() => router.push('/dashboard'), 1500);
    }
  };

  return (
    <Card className="w-full rounded-2xl shadow-2xl border">
      <form onSubmit={handleSubmit} className="p-6">
        <CardHeader className="text-center p-0 mb-4">
          <CardTitle className="text-2xl font-headline">Set a new password</CardTitle>
          <CardDescription className="text-sm text-muted-foreground mt-1">Enter a new password to update your account.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {message && <div className="text-sm text-foreground bg-green-50 p-2 rounded">{message}</div>}
          {error && <div className="text-sm text-destructive bg-destructive/10 p-2 rounded">{error}</div>}

          <div className="grid gap-2 relative">
            <Label htmlFor="password">New Password</Label>
            <Input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="absolute right-1 top-7 h-7 w-7" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="grid gap-2 relative">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input id="confirmPassword" type={showConfirm ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            <button type="button" className="absolute right-1 top-7 h-7 w-7" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? 'Hide password' : 'Show password'}>
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isLoading}>{isLoading ? 'Updating...' : 'Update password'}</Button>
        </CardFooter>
      </form>
    </Card>
  );
}
