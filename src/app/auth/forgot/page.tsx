import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

export default function ForgotPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:flex items-center justify-center bg-gradient-to-br from-indigo-600 via-violet-600 to-pink-500 text-white p-12">
        <div className="max-w-md text-center">
          <h1 className="text-4xl font-extrabold mb-4">Forgot Password</h1>
          <p className="text-lg opacity-90 mb-6">No worries — enter your email and we'll send you a link to reset your password.</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center">
            <div className="text-center">
              <div className="text-3xl font-extrabold">Quizwise</div>
              <p className="text-sm text-muted-foreground">Password recovery</p>
            </div>
          </div>

          <ForgotPasswordForm />
        </div>
      </div>
    </div>
  );
}
