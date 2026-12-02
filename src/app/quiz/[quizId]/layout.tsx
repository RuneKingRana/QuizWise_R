import { Icons } from '@/components/icons';
import Link from 'next/link';

export default function QuizLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
        <header className="container mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
                <Icons.logo className="h-8 w-8 text-primary" />
                <span className="text-2xl font-bold font-headline text-foreground">
                    QuizWise
                </span>
            </Link>
        </header>
        <main className="flex-grow flex items-center justify-center p-4">
            {children}
        </main>
        <footer className="bg-card">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 flex justify-center items-center">
            <p className="text-muted-foreground">&copy; {new Date().getFullYear()} QuizWise</p>
            </div>
        </footer>
    </div>
  );
}
