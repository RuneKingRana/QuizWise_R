'use client';

import { useState, useActionState } from 'react';
import { signup } from '@/app/auth/actions';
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
import { AlertCircle, CheckCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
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
      {pending ? <Loader2 className="animate-spin" /> : 'Create Account'}
    </Button>
  );
}


export function SignupForm() {
  const [state, action] = useActionState(signup, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <Card className="w-full rounded-2xl shadow-2xl border">
      <form action={action} className="p-6">
        <CardHeader className="text-center p-0 mb-4">
          <div className="mx-auto mb-4 h-20 w-20 rounded-full bg-gradient-to-br from-emerald-600/30 to-cyan-500/30 flex items-center justify-center text-white font-bold">
            <Icons.logo className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-2xl font-headline">Create your account</CardTitle>
          <CardDescription className="text-sm text-muted-foreground mt-1">
            Sign up to start creating interactive quizzes for your students.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {state?.message && (
            <Alert variant={state.errors && Object.keys(state.errors).length > 0 ? 'destructive' : 'default'} className={!(state.errors && Object.keys(state.errors).length > 0) ? 'border-green-500 text-green-700' : ''}>
             {state.errors && Object.keys(state.errors).length > 0 ? <AlertCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
              <AlertTitle>{state.errors && Object.keys(state.errors).length > 0 ? 'Error' : 'Success'}</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              name="email"
              placeholder="name@example.com"
              required
            />
            {state?.errors?.email && (
              <p className="text-sm text-destructive">{state.errors.email[0]}</p>
            )}
          </div>
          <div className="grid gap-2 relative">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type={showPassword ? 'text' : 'password'} name="password" required />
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
             {state?.errors?.password && (
              <p className="text-sm text-destructive">{state.errors.password[0]}</p>
            )}
          </div>
          <div className="grid gap-2 relative">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              name="confirmPassword"
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-7 h-7 w-7"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
              <span className="sr-only">
                {showConfirmPassword ? 'Hide password' : 'Show password'}
              </span>
            </Button>
             {state?.errors?.confirmPassword && (
              <p className="text-sm text-destructive">{state.errors.confirmPassword[0]}</p>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <SubmitButton />
          <div className="text-center text-sm">
            <div className="mb-1">
              <Link href="/auth/forgot" className="underline text-primary">Forgot password?</Link>
            </div>
            <div>
              Already have an account?{' '}
              <Link href="/auth/login" className="underline text-primary">
                Sign in
              </Link>
            </div>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
