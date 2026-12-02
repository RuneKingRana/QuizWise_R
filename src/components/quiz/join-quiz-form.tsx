'use client';

import { useActionState } from 'react';
import { joinQuiz } from '@/app/quiz/[quizId]/actions';
import { Tables } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';

type QuizInfo = Pick<Tables<'quizzes'>, 'id' | 'title' | 'description'>;

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button className="w-full" type="submit" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : 'Join Quiz'}
        </Button>
    )
}

export function JoinQuizForm({ quiz }: { quiz: QuizInfo }) {
  const [state, formAction] = useActionState(joinQuiz, undefined);

  return (
    <Card className="w-full max-w-md">
      <form action={formAction}>
        <input type="hidden" name="quizId" value={quiz.id} />
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-headline">{quiz.title}</CardTitle>
          <CardDescription>
            {quiz.description || 'Enter your details to begin.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {state?.message && state.errors?._form && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" name="name" placeholder="John Doe" required />
            {state?.errors?.name && <p className="text-sm text-destructive">{state.errors.name[0]}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              name="email"
              placeholder="name@example.com"
              required
            />
            {state?.errors?.email && <p className="text-sm text-destructive">{state.errors.email[0]}</p>}
          </div>
        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}
