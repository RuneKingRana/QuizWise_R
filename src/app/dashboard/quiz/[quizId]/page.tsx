import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';
import { QuizSettingsForm } from '@/components/quiz/quiz-settings-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
  } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import ParticipantAttemptView from '@/components/dashboard/participant-attempt-view';

export default async function QuizSettingsPage({
  params,
}: {
  params: { quizId: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login');
  }

  const { quizId } = await params;

  const { data: quiz, error: quizError } = await supabase
    .from('quizzes')
    .select('*')
    .eq('id', quizId)
    .eq('teacher_id', user.id)
    .single();

  if (quizError || !quiz) {
    notFound();
  }

  const { data: participants, error: participantsError } = await supabase
    .from('participants')
    .select('*, attempts(*)')
    .eq('quiz_id', quizId)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">{quiz.title}</h1>
        <p className="text-muted-foreground">{quiz.description}</p>
      </div>

      <QuizSettingsForm quiz={quiz} quizId={quizId} />
      
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Participants & Results</CardTitle>
            <CardDescription>Here are the results from participants who have taken your quiz.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {/* Desktop / large screens: keep table but allow horizontal scroll */}
          <div className="hidden md:block overflow-auto">
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead className="text-right">Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants && participants.length > 0 ? (
                  participants.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.email}</TableCell>
                      <TableCell>
                        <Badge variant={p.attempts.length > 0 ? 'default' : 'secondary'} className={p.attempts.length > 0 ? 'bg-green-500' : ''}>
                          {p.attempts.length > 0 ? 'Completed' : 'Joined'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{p.attempts[0]?.score ?? 'N/A'}</TableCell>
                      <TableCell className="text-right">
                        {p.attempts[0]?.submitted_at ? formatDistanceToNow(new Date(p.attempts[0].submitted_at), { addSuffix: true }) : 'N/A'}
                      </TableCell>
                      <TableCell className="text-right">{p.attempts[0] ? <ParticipantAttemptView attemptId={p.attempts[0].id} /> : null}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24">
                      No participants yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Mobile: stacked cards for readability */}
          <div className="md:hidden space-y-2">
            {participants && participants.length > 0 ? (
              participants.map((p) => (
                <Card key={p.id} className="p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-sm text-muted-foreground">{p.email}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm">{p.attempts[0]?.score ?? 'N/A'}</div>
                      <div className="text-xs text-muted-foreground">{p.attempts[0]?.submitted_at ? formatDistanceToNow(new Date(p.attempts[0].submitted_at), { addSuffix: true }) : 'N/A'}</div>
                      <div className="mt-2">{p.attempts[0] ? <ParticipantAttemptView attemptId={p.attempts[0].id} /> : null}</div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <Badge variant={p.attempts.length > 0 ? 'default' : 'secondary'} className={p.attempts.length > 0 ? 'bg-green-500' : ''}>
                      {p.attempts.length > 0 ? 'Completed' : 'Joined'}
                    </Badge>
                  </div>
                </Card>
              ))
            ) : (
              <div className="text-center h-24">No participants yet.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
