
'use client';

import { useState, useEffect, useActionState } from 'react';
import { updateQuizSettings } from '@/app/dashboard/quiz/[quizId]/actions';
import { useToast } from '@/hooks/use-toast';
import { Tables } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Copy, Clock, Users, BookOpen, Loader2, Trash2, AlertTriangle } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import QuizPreviewView from '@/components/dashboard/quiz-preview-view';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { deleteQuiz } from '@/app/dashboard/actions';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

type Quiz = Tables<'quizzes'>;

function SaveButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Settings
        </Button>
    )
}

export function QuizSettingsForm({ quiz, quizId }: { quiz: Quiz; quizId?: string }) {
  const { toast } = useToast();
  const router = useRouter();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isActive, setIsActive] = useState(quiz.is_active);
  const [quizMode, setQuizMode] = useState(quiz.quiz_mode);
  const [timeLimit, setTimeLimit] = useState(quiz.time_limit ?? 0);
  const [shareLink, setShareLink] = useState('');

  const [state, formAction] = useActionState(updateQuizSettings, undefined);

  useEffect(() => {
    // window is only available on the client
    if (typeof window !== 'undefined') {
        setShareLink(`${window.location.origin}/quiz/${quiz.id}`);
    }
  }, [quiz.id]);

  useEffect(() => {
    if (state?.message && !state.errors) {
        toast({
            title: 'Success!',
            description: state.message,
        });
    } else if (state?.message && state.errors) {
        toast({
            title: 'Error',
            description: state.message,
            variant: 'destructive',
        });
    }
  }, [state, toast]);


  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareLink);
    toast({
      title: 'Link Copied!',
      description: 'The quiz link has been copied to your clipboard.',
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quiz Settings</CardTitle>
        <CardDescription>
          Manage access, timing, and other settings for your quiz.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-8">
          <input type="hidden" name="quizId" value={quiz.id} />
          
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className='space-y-0.5'>
                <Label htmlFor="is_active" className='text-base'>Activate Quiz</Label>
                <p className='text-sm text-muted-foreground'>Allow participants to join and take this quiz.</p>
            </div>
            <Switch
              id="is_active"
              name="is_active"
              checked={isActive}
              onCheckedChange={setIsActive}
              value={String(isActive)}
            />
          </div>
          {/* Desktop: show See Quiz inline next to the toggle */}
                <div className="hidden md:block">
                  {quizId ? <QuizPreviewView quizId={quizId} triggerLabel="See Quiz" /> : null}
                </div>
            {/* Mobile: show See Quiz under the toggle */}
            {quizId ? <div className="md:hidden mt-3"><QuizPreviewView quizId={quizId} triggerLabel="See Quiz" /></div> : null}

          <div className="space-y-2">
            <Label>Share Link</Label>
            <div className="flex gap-2">
              <Input value={shareLink} readOnly />
              <Button type="button" variant="secondary" onClick={handleCopyLink}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="quiz-mode">Quiz Mode</Label>
              <Select name="quiz_mode" defaultValue={quizMode} onValueChange={(val) => setQuizMode(val as any)}>
                <SelectTrigger id="quiz-mode">
                  <SelectValue placeholder="Select a mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="practice">
                    <div className='flex items-center gap-2'><BookOpen className='h-4 w-4'/> Practice</div>
                  </SelectItem>
                  <SelectItem value="timed">
                    <div className='flex items-center gap-2'><Clock className='h-4 w-4'/> Timed</div>
                  </SelectItem>
                  <SelectItem value="live">
                    <div className='flex items-center gap-2'><Users className='h-4 w-4'/> Live Competition</div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className='text-xs text-muted-foreground'>
                {quizMode === 'practice' && 'Participants can take it anytime.'}
                {quizMode === 'timed' && 'The entire quiz has a time limit.'}
                {quizMode === 'live' && 'Compete in real-time with a leaderboard.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="time-limit">Time Limit (minutes)</Label>
              <Input
                id="time-limit"
                name="time_limit"
                type="number"
                placeholder="e.g., 30"
                defaultValue={timeLimit}
                onChange={(e) => setTimeLimit(Number(e.target.value))}
                disabled={quizMode !== 'timed'}
              />
               <p className='text-xs text-muted-foreground'>
                Set to 0 or leave blank for no time limit.
              </p>
            </div>
          </div>
          
          <div className="flex items-center justify-start gap-2 flex-wrap">
            <SaveButton />

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive" disabled={isDeleting} className="min-w-0">
                  {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                  Delete Quiz
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="text-destructive" /> Delete Quiz
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the quiz and all associated data.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={async () => {
                      // confirm deletion
                      startDeleteTransition(async () => {
                        const result = await deleteQuiz(quiz.id);
                        if (result.error) {
                          toast({ title: 'Error', description: result.error, variant: 'destructive' });
                        } else {
                          toast({ title: 'Deleted', description: 'Quiz deleted successfully.' });
                          router.push('/dashboard');
                        }
                      });
                    }}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

        </form>
      </CardContent>
    </Card>
  );
}
