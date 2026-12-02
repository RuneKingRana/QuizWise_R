import { LoginForm } from '@/components/auth/login-form';
import { Icons } from '@/components/icons';

export default function LoginPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:flex items-center justify-center bg-gradient-to-br from-indigo-600 via-violet-600 to-pink-500 text-white p-12">
        <div className="max-w-md text-center">
          <div className="mb-6">
            <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-white/20 text-white text-2xl font-bold">
              <Icons.logo className="h-10 w-10 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-extrabold mb-4">Welcome back</h1>
          <p className="text-lg opacity-90 mb-6">Sign in to create and manage beautiful quizzes. Invite participants instantly and track results in real-time.</p>
          <ul className="text-left space-y-2 max-w-sm mx-auto">
            <li className="flex items-start gap-3"><span className="font-bold">•</span> Intuitive dashboard</li>
            <li className="flex items-start gap-3"><span className="font-bold">•</span> Real-time results</li>
            <li className="flex items-start gap-3"><span className="font-bold">•</span> Secure authentication</li>
          </ul>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center">
            <div className="text-center">
              <div className="text-3xl font-extrabold">Quizwise</div>
            </div>
          </div>

          <LoginForm />

          <p className="text-center text-sm text-muted-foreground mt-4">By signing in you agree to our <a className="underline">Terms</a>.</p>
        </div>
      </div>
    </div>
  );
}
