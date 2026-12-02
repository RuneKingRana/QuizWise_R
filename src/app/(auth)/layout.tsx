import { Icons } from '@/components/icons';
import Link from 'next/link';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="absolute top-4 left-4 md:top-8 md:left-8">
        <Link href="/" className="flex items-center gap-2">
          <Icons.logo className="h-8 w-8 text-primary" />
          <span className="text-2xl font-bold font-headline text-foreground">
            QuizWise
          </span>
        </Link>
      </div>
      <div className="w-full max-w-sm">
        {children}
      </div>
    </div>
  );
}
