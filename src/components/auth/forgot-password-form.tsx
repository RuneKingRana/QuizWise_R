'use client';

import { useState } from 'react';
import { useActionState } from 'react';
import { sendResetLink } from '@/app/auth/actions';
import { createClient as createBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useFormStatus } from 'react-dom';
import Link from 'next/link';

export function ForgotPasswordForm() {
  const [state, action] = useActionState(sendResetLink, undefined);
  const { pending } = useFormStatus();
  const [email, setEmail] = useState('');
  const [localMessage, setLocalMessage] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Client-side submit to ensure redirectTo uses window.location.origin
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLocalMessage(null);
    setLocalError(null);

    try {
      const supabase = createBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset`,
      });

      if (error) {
        setLocalError(error.message);
      } else {
        setLocalMessage('If an account exists, you will receive an email with password reset instructions.');
      }
    } catch (err: any) {
      setLocalError(err?.message || 'Failed to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full rounded-2xl shadow-2xl border">
      <form onSubmit={handleSubmit} className="p-6">
        <CardHeader className="text-center p-0 mb-4">
          <CardTitle className="text-2xl font-headline">Forgot password?</CardTitle>
          <CardDescription className="text-sm text-muted-foreground mt-1">Enter your account email and we'll send a link to reset your password.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {localMessage ? (
            <Alert>
              <AlertTitle>Info</AlertTitle>
              <AlertDescription>{localMessage}</AlertDescription>
            </Alert>
          ) : localError ? (
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{localError}</AlertDescription>
            </Alert>
          ) : state?.message ? (
            <Alert variant={state.errors && Object.keys(state.errors).length > 0 ? 'destructive' : 'default'}>
              <AlertTitle>{state.errors && Object.keys(state.errors).length > 0 ? 'Error' : 'Info'}</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="name@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
            {(localError && <p className="text-sm text-destructive">{localError}</p>) || (state?.errors?.email && <p className="text-sm text-destructive">{state.errors.email[0]}</p>)}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={pending || loading}>{pending || loading ? 'Sending...' : 'Send reset password link'}</Button>
          <div className="text-center text-sm">
            Remembered your password?{' '}
            <Link href="/auth/login" className="underline text-primary">Sign in</Link>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
