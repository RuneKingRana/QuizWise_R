'use client';

import { useEffect, useState } from 'react';
import { createClient as createBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { QuizList } from '@/components/dashboard/quiz-list';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';

export default function DashboardClientFallback() {
  const [loading, setLoading] = useState(true);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    const supabase = createBrowserClient();

    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data?.user) {
        router.push('/auth/login');
        return;
      }

      const { data: quizzesData, error } = await supabase
        .from('quizzes')
        .select('id, title, description, created_at, is_active')
        .eq('teacher_id', data.user.id)
        .order('created_at', { ascending: false });

      if (!error) setQuizzes(quizzesData ?? []);
      setLoading(false);
    })();
  }, [router]);

  if (loading) return <div>Loading...</div>;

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
