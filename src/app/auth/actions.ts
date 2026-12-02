'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

const signupSchema = z
  .object({
    email: z.string().email({ message: 'Invalid email address' }),
    password: z
      .string()
      .min(8, { message: 'Password must be at least 8 characters long' }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

function getRequestOrigin(headersList: Headers): string {
  const origin = headersList.get('origin');
  if (origin) return origin;
  const host = headersList.get('x-forwarded-host') ?? headersList.get('host');
  if (host) {
    const proto = headersList.get('x-forwarded-proto')?.split(',')[0].trim() ?? 'https';
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
}

export async function signup(prevState: any, formData: FormData) {
  const supabase = createClient();
  const headersList = await headers();
  const origin = getRequestOrigin(headersList);

  const validatedFields = signupSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      message: 'Invalid form data.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { email, password } = validatedFields.data;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return {
      message: error.message,
      errors: {},
    };
  }

  return {
    message: 'Check your email to continue the sign-in process.',
    errors: {},
  };
}

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

export async function login(prevState: any, formData: FormData) {
  const supabase = createClient();

  const validatedFields = loginSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      message: 'Invalid form data.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { email, password } = validatedFields.data;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return {
      message: 'Could not authenticate user. Please check your credentials.',
      errors: {},
    };
  }

  return redirect('/dashboard');
}

export async function sendResetLink(prevState: any, formData: FormData) {
  const supabase = createClient();
  const headersList = await headers();
  const origin = getRequestOrigin(headersList);

  const email = formData.get('email') as string;
  if (!email) {
    return { message: 'Invalid form data.', errors: { email: ['Email is required'] } };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/reset`,
  });

  if (error) {
    return { message: error.message, errors: {} };
  }

  return { message: 'If an account exists, you will receive an email with password reset instructions.' };
}

export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/auth/login');
}
