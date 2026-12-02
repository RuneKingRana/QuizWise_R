
'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { FilePlus2, Trash2, Loader2, AlertTriangle, Play, Pause, Settings, Share2, Eye } from 'lucide-react';
import QuizPreviewView from '@/components/dashboard/quiz-preview-view';

import { Tables } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { deleteQuiz, toggleQuizStatus } from '@/app/dashboard/actions';
import { useToast } from '@/hooks/use-toast';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
  } from "@/components/ui/tooltip"

type Quiz = Pick<
  Tables<'quizzes'>,
  'id' | 'title' | 'description' | 'created_at' | 'is_active'
>;

export function QuizList({ quizzes }: { quizzes: Quiz[] }) {
  if (quizzes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 p-12 text-center h-[450px]">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
          <FilePlus2 className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="mt-6 text-2xl font-bold font-headline">No quizzes yet</h2>
        <p className="mt-2 text-muted-foreground">
          You have not created any quizzes. Get started by creating a new one.
        </p>
        <Button className="mt-6" asChild>
          <Link href="/dashboard/create">Create Quiz</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {quizzes.map((quiz) => (
        <QuizCard key={quiz.id} quiz={quiz} />
      ))}
    </div>
  );
}


function QuizCard({ quiz }: { quiz: Quiz }) {
    const [isDeletePending, startDeleteTransition] = useTransition();
    const [isTogglePending, startToggleTransition] = useTransition();
    const { toast } = useToast();

    const handleShare = async () => {
        const quizLink = `${window.location.origin}/quiz/${quiz.id}`;
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(quizLink);
            } else {
                const textarea = document.createElement('textarea');
                textarea.value = quizLink;
                textarea.style.position = 'fixed';
                textarea.style.left = '-9999px';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
            }

            toast({ title: 'Copied', description: 'Quiz link copied to clipboard.' });
        } catch (error) {
            toast({ title: 'Error', description: 'Unable to copy link.', variant: 'destructive' });
        }
    }; 

    const handleDelete = () => {
        startDeleteTransition(async () => {
            const result = await deleteQuiz(quiz.id);
            if (result.error) {
                toast({
                    title: 'Error',
                    description: result.error,
                    variant: 'destructive',
                });
            } else {
                toast({
                    title: 'Success',
                    description: 'Quiz deleted successfully.',
                });
            }
        });
    };

    const handleToggleStatus = () => {
        startToggleTransition(async () => {
            const result = await toggleQuizStatus(quiz.id, quiz.is_active);
             if (result.error) {
                toast({
                    title: 'Error',
                    description: result.error,
                    variant: 'destructive',
                });
            } else {
                 toast({
                    title: 'Success',
                    description: `Quiz has been ${quiz.is_active ? 'deactivated' : 'activated'}.`,
                });
            }
        })
    }

    return (
    <TooltipProvider>
        <Card className="flex flex-col">
          <CardHeader>
            <div className="flex justify-between items-start">
                <Link href={`/dashboard/quiz/${quiz.id}`}>
                    <CardTitle className="font-headline text-xl hover:underline">{quiz.title}</CardTitle>
                </Link>
              <Badge variant={quiz.is_active ? 'default' : 'secondary'} className={quiz.is_active ? 'bg-green-500' : ''}>
                {quiz.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <CardDescription className="line-clamp-2">
              {quiz.description || 'No description provided.'}
            </CardDescription>
          </CardHeader>
          <div className="flex-grow" />
          <CardFooter className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-muted-foreground w-full md:w-auto">
              Created {new Date(quiz.created_at).toLocaleDateString()}
            </p>
            <div className='flex gap-2 flex-wrap w-full md:w-auto md:justify-end'>
              <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant={quiz.is_active ? 'secondary' : 'default'} size="icon" onClick={handleToggleStatus} disabled={isTogglePending}>
                        {isTogglePending ? <Loader2 className="h-4 w-4 animate-spin" /> : (quiz.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />)}
                        <span className="sr-only">{quiz.is_active ? 'Deactivate Quiz' : 'Activate Quiz'}</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{quiz.is_active ? 'Deactivate Quiz' : 'Activate Quiz'}</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" asChild>
                        <Link href={`/dashboard/quiz/${quiz.id}`}>
                            <Settings className="h-4 w-4" />
                            <span className="sr-only">Settings</span>
                        </Link>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Quiz Settings</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={handleShare}>
                        <Share2 className="h-4 w-4" />
                        <span className="sr-only">Share</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Copy Link</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <QuizPreviewView quizId={quiz.id} />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>See Quiz</p>
                </TooltipContent>
              </Tooltip>              
              <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="icon">
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                      <AlertDialogHeader>
                          <AlertDialogTitle className="flex items-center gap-2">
                              <AlertTriangle className="text-destructive"/> Are you absolutely sure?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the quiz and all associated data, including questions, participants, and their results.
                          </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                          <AlertDialogCancel disabled={isDeletePending}>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                              onClick={handleDelete}
                              disabled={isDeletePending}
                              className="bg-destructive hover:bg-destructive/90"
                          >
                              {isDeletePending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                              Delete
                          </AlertDialogAction>
                      </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardFooter>
        </Card>
        </TooltipProvider>
    );
}
