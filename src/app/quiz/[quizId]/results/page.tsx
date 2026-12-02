import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Award, BarChart } from 'lucide-react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
  } from '@/components/ui/table';

export default async function QuizResultsPage({ params }: { params: { quizId: string } }) {
    const cookieStore = await cookies();
    const supabase = createClient();

    const { quizId } = await params;

    const participantCookie = cookieStore.get(`quiz_participant_${quizId}`);
    if (!participantCookie) {
      return redirect(`/quiz/${quizId}`);
    }
    const participant = JSON.parse(participantCookie.value);

    const scoreCookie = cookieStore.get(`quiz_result_${quizId}_${participant.id}`);
    let finalScore = scoreCookie?.value;

    // Check if user has an attempt, if so, they can see results.
    const {data: attempt, error: attemptError} = await supabase.from('attempts').select('score').eq('participant_id', participant.id).eq('quiz_id', quizId).order('submitted_at', { ascending: false }).limit(1).single();
    
    if (attemptError || !attempt) {
        // This can happen if they finished the quiz but didn't submit properly or left.
        // Redirect them to take it, which will then redirect to results if they already have an attempt.
        return redirect(`/quiz/${quizId}/take`);
    }

    if (!finalScore) {
        finalScore = String(attempt.score);
    }

    const {data: quiz, error: quizError} = await supabase.from('quizzes').select('title, quiz_mode').eq('id', quizId).single();

    if (quizError || !quiz) {
        return notFound();
    }
    
    // Fetch leaderboard data if live mode
    let leaderboard: any[] = [];
    if(quiz.quiz_mode === 'live') {
        const { data, error } = await supabase
            .from('attempts')
            .select('score, participants(name)')
            .eq('quiz_id', quizId)
            .order('score', { ascending: false })
            .limit(10);
        if (data) {
            leaderboard = data;
        }
    }

    return (
        <div className='flex flex-col items-center gap-8 w-full max-w-4xl'>
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className='mx-auto bg-primary text-primary-foreground rounded-full h-16 w-16 flex items-center justify-center mb-4'>
                        <Award className='h-8 w-8'/>
                    </div>
                    <CardTitle className="text-3xl font-headline">Quiz Complete!</CardTitle>
                    <CardDescription>Well done, {participant.name}!</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Your Score</p>
                    <p className="text-6xl font-bold my-2">{finalScore}%</p>
                </CardContent>
            </Card>

            {quiz.quiz_mode === 'live' && (
                 <Card className="w-full">
                    <CardHeader>
                        <CardTitle className='flex items-center gap-2'><BarChart/> Live Leaderboard</CardTitle>
                        <CardDescription>See how you stack up against other participants.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Rank</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead className='text-right'>Score</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {leaderboard.map((entry: any, index) => (
                                    <TableRow key={index} className={entry.participants?.name === participant.name ? 'bg-muted/80' : ''}>
                                        <TableCell className='font-bold'>#{index + 1}</TableCell>
                                        <TableCell>{entry.participants?.name}</TableCell>
                                        <TableCell className='text-right font-medium'>{entry.score}%</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
