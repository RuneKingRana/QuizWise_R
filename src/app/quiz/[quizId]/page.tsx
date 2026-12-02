import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { JoinQuizForm } from '@/components/quiz/join-quiz-form';

export default async function JoinQuizPage({
  params,
}: {
  params: { quizId: string };
}) {
  const supabase = createClient();

  const { quizId } = await params;

  const { data: quiz, error } = await supabase
    .from('quizzes')
    .select('id, title, description, is_active')
    .eq('id', quizId)
    .single();
    //.single<{ id: string; title: string; description: string; is_active: boolean }>();

  if (error || !quiz) {
    return notFound();
  }

  if (!quiz.is_active) {
    return (
        <div className="text-center">
            <h1 className="text-3xl font-bold font-headline">Quiz Not Active</h1>
            <p className="text-muted-foreground mt-2">The teacher has not started this quiz session yet. Please check back later.</p>
        </div>
    )
  }

  return <JoinQuizForm quiz={quiz} />;
}
