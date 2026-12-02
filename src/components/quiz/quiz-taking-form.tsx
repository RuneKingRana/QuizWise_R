'use client';

import { useState, useEffect, useTransition, useCallback } from 'react';
import { Tables } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { submitQuiz } from '@/app/quiz/[quizId]/actions';
import { useRouter } from 'next/navigation';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription } from '@/components/ui/alert-dialog';
import { Loader2 } from 'lucide-react';

type Quiz = Pick<Tables<'quizzes'>, 'id' | 'title' | 'time_limit' | 'quiz_mode'>;
type Question = Pick<Tables<'questions'>, 'id' | 'question_text' | 'options' | 'question_type'>;
type Participant = { id: string; name: string };

export function QuizTakingForm({
  quiz,
  questions,
  participant,
}: {
  quiz: Quiz;
  questions: Question[];
  participant: Participant;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [timeLeft, setTimeLeft] = useState(quiz.time_limit ? quiz.time_limit * 60 : null);
  const [isPending, startTransition] = useTransition();

  const handleAnswerChange = (questionId: string, value: string, isMultiChoice: boolean) => {
    setAnswers((prev) => {
      const existingAnswers = prev[questionId] || [];
      if (isMultiChoice) {
        if (existingAnswers.includes(value)) {
          return { ...prev, [questionId]: existingAnswers.filter((a) => a !== value) };
        } else {
          return { ...prev, [questionId]: [...existingAnswers, value] };
        }
      } else {
        return { ...prev, [questionId]: [value] };
      }
    });
  };

  const handleSubmit = useCallback(() => {
    if (isPending) return;
    startTransition(async () => {
        try {
            await submitQuiz(quiz.id, participant.id, answers);
            router.push(`/quiz/${quiz.id}/results`);
        } catch (error: any) {
            console.error(error);
            toast({ title: 'Error', description: error?.message ?? 'Could not submit quiz.', variant: 'destructive' });
        }
    });
  }, [quiz.id, participant.id, answers, router, isPending]);

  useEffect(() => {
    if (quiz.quiz_mode !== 'timed' || timeLeft === null) return;

    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, quiz.quiz_mode, handleSubmit]);

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  
  const isMultiChoice = currentQuestion.question_type === 'multiple correct';

  if (isPending) {
    return (
        <AlertDialog open={true}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Submitting your answers...</AlertDialogTitle>
                    <AlertDialogDescription className='flex items-center justify-center pt-4'>
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </AlertDialogDescription>
                </AlertDialogHeader>
            </AlertDialogContent>
        </AlertDialog>
    );
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <div className="flex justify-between items-center mb-4">
            <CardTitle className="font-headline text-2xl">{quiz.title}</CardTitle>
            {quiz.quiz_mode === 'timed' && timeLeft !== null && (
                <div className="font-mono text-lg font-semibold tabular-nums bg-muted px-2 py-1 rounded-md">
                    {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                </div>
            )}
        </div>
        <Progress value={progress} />
      </CardHeader>
      <CardContent>
        <div className='p-4 border rounded-lg bg-card'>
            <h2 className="text-xl font-semibold mb-4">
                Question {currentQuestionIndex + 1}: {currentQuestion.question_text}
            </h2>
            <div className="space-y-4">
            {currentQuestion.question_type === 'Short Answer' ? (
                <Input 
                    placeholder="Your answer..."
                    value={answers[currentQuestion.id]?.[0] || ''}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value, false)}
                />
            ) : (currentQuestion.options as string[]).map((option, index) => (
                <div
                  key={index}
                  onClick={(e) => {
                    // Ignore clicks coming from interactive elements inside the option (input, button, svg, a)
                    const tag = (e.target as HTMLElement).tagName;
                    if (["INPUT", "BUTTON", "A", "SVG", "PATH"].includes(tag)) return;

                    if (isMultiChoice) {
                      handleAnswerChange(currentQuestion.id, option, true);
                    } else {
                      handleAnswerChange(currentQuestion.id, option, false);
                    }
                  }}
                  className="flex items-center space-x-3 p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors cursor-pointer"
                >
                    {isMultiChoice ? (
                        <Checkbox
                            id={`${currentQuestion.id}-${index}`}
                            checked={answers[currentQuestion.id]?.includes(option)}
                            onCheckedChange={() => handleAnswerChange(currentQuestion.id, option, true)}
                        />
                    ) : (
                        <RadioGroup
                            onValueChange={(val) => handleAnswerChange(currentQuestion.id, val, false)}
                            value={answers[currentQuestion.id]?.[0]}
                            className="w-full"
                        >
                            <div className="flex items-center space-x-3">
                                <RadioGroupItem value={option} id={`${currentQuestion.id}-${index}`} />
                            </div>
                        </RadioGroup>
                    )}
                    <Label htmlFor={`${currentQuestion.id}-${index}`} className="flex-1 cursor-pointer">{option}</Label>
                </div>
            ))}
            </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
          disabled={currentQuestionIndex === 0}
        >
          Previous
        </Button>
        {currentQuestionIndex < questions.length - 1 ? (
          <Button onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}>
            Next
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={isPending}>
            Submit Quiz
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
