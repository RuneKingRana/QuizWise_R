'use client';

import { useState, useActionState } from 'react';
import { login } from '@/app/auth/actions';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { Icons } from '@/components/icons';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      className="w-full"
      type="submit"
      disabled={pending}
    >
      {pending ? <Loader2 className="animate-spin" /> : 'Sign In'}
    </Button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Card className="w-full rounded-2xl shadow-2xl border">
      <form action={action} className="p-6">
        <CardHeader className="text-center p-0 mb-4">
          <div className="mx-auto mb-4 h-20 w-20 rounded-full bg-gradient-to-br from-indigo-600/20 via-violet-600/20 to-pink-500/20 flex items-center justify-center text-white font-bold">
            <Icons.logo className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-2xl font-headline">Sign in to Quizwise</CardTitle>
          <CardDescription className="text-sm text-muted-foreground mt-1">
            Use your account to manage quizzes and view results.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {state?.message && state.message !== 'Invalid form data.' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              name="email"
              placeholder="m@example.com"
              required
            />
          </div>
          <div className="grid gap-2 relative">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-7 h-7 w-7"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
              <span className="sr-only">
                {showPassword ? 'Hide password' : 'Show password'}
              </span>
            </Button>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <SubmitButton />
          <div className="text-center text-sm">
            <div className="mb-1">
              <Link href="/auth/forgot" className="underline text-primary">
                Forgot password?
              </Link>
            </div>
            <div>
              Don&apos;t have an account?{' '}
              <Link href="/auth/signup" className="underline text-primary">
                Sign up
              </Link>
            </div>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
