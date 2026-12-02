import { createClient } from '@/lib/supabase/server';
import { QuizList } from '@/components/dashboard/quiz-list';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    // If there's no server-side session yet (e.g., user just updated password and session is client-side),
    // render a client-side fallback that will read the session from the browser and fetch quizzes.
    const DashboardClientFallback = (await import('@/components/dashboard/dashboard-client-fallback')).default;
    return <DashboardClientFallback />;
  }

  const { data: quizzes, error } = await supabase
    .from('quizzes')
    .select('id, title, description, created_at, is_active')
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
            <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
            <p className="text-muted-foreground">Here are all the quizzes you've created.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/create">
            <Plus className="mr-2 h-4 w-4" />
            Create Quiz
          </Link>
        </Button>
      </div>
      <QuizList quizzes={quizzes ?? []} />
    </div>
  );
}
