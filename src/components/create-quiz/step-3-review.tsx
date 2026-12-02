'use client';

import { useEffect, useTransition } from 'react';
import { useFormContext, useFieldArray, Controller } from 'react-hook-form';
import { useActionState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Plus, Trash2, Loader2 } from 'lucide-react';
import { createQuiz, FormState } from '@/app/dashboard/create/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { Checkbox } from '../ui/checkbox';
import { QuizFormValues } from './create-quiz-form';
import { useFormStatus } from 'react-dom';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { useToast } from '@/hooks/use-toast';


interface Step3Props {
  onBack: () => void;
  teacherId: string;
  onRegenerate?: () => Promise<void>;
  isRegenerating?: boolean;
  regenerateError?: string | null;
  isManual?: boolean;
  onClear?: () => void;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 className="mr-2 animate-spin" /> : 'Save Quiz'}
    </Button>
  );
}

export function Step3_Review({ onBack, teacherId, onRegenerate, isRegenerating, regenerateError, isManual, onClear }: Step3Props) {
  const { register, handleSubmit, formState: { errors }, control, getValues, setValue, watch } = useFormContext<QuizFormValues>();
  const { fields, append, remove, update } = useFieldArray({
      control,
      name: "questions"
  });
  const [state, formAction] = useActionState<FormState, FormData>(createQuiz, { message: '' });
  const [isPendingTransition, startTransition] = useTransition();
  const { toast } = useToast();

  useEffect(() => {
    if (state.message && state.errors) {
      toast({
        title: "Error",
        description: state.message,
        variant: 'destructive'
      });
    }
  }, [state, toast]);


  const onSubmit = (data: QuizFormValues) => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('description', data.description || '');
    formData.append('questions', JSON.stringify(data.questions));
    formData.append('teacherId', teacherId);
    // Call the form action inside a transition to ensure `useActionState` behaves correctly
    startTransition(() => {
      // We intentionally don't `await` here; the hook handles pending state
      formAction(formData);
    });
  };
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Step 3: Review and Save</CardTitle>
          <CardDescription>Review the generated questions, make any edits, and save your quiz.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {state?.message && state.errors?._form && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error Saving Quiz</AlertTitle>
              <AlertDescription>{state.errors._form.join(', ')}</AlertDescription>
            </Alert>
          )}

          {/** Show regenerate errors if any */}
          {regenerateError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Regeneration Failed</AlertTitle>
              <AlertDescription>{regenerateError}</AlertDescription>
            </Alert>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Quiz Title</Label>
              <Input id="title" {...register('title')} placeholder="e.g., World War II History" />
              {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Quiz Description (Optional)</Label>
              <Input id="description" {...register('description')} placeholder="A brief overview of the quiz content" />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium">Questions</h3>
            {fields.map((field, index) => {
              const questionType = watch(`questions.${index}.type`);
              const isMultiChoice = questionType === 'multiple correct';

              return (
              <Card key={field.id} className="p-4 bg-background/50">
                <div className="flex justify-between items-start mb-4">
                    <Label className="font-bold">Question {index + 1}</Label>
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                </div>
                <div className="space-y-4">
                    <Textarea 
                        {...register(`questions.${index}.question`)} 
                        placeholder="Question text"
                    />
                     {errors.questions?.[index]?.question && <p className="text-sm text-destructive">{errors.questions?.[index]?.question?.message}</p>}
                    
                    <div className="space-y-2">
                        <Label>Options & Correct Answers</Label>
                        
                        <Controller
                            name={`questions.${index}.correctAnswers`}
                            control={control}
                            render={({ field: correctAnswersField }) => (
                                <RadioGroup
                                    // Use onValueChange for single-select (RadioGroup)
                                    onValueChange={(value) => !isMultiChoice && correctAnswersField.onChange([value])}
                                    // Set value for single-select
                                    value={!isMultiChoice && correctAnswersField.value ? correctAnswersField.value[0] : ''}
                                >
                                    {(watch(`questions.${index}.options`) || []).map((option: string, optionIndex: number) => {
                                        const optionValue = getValues(`questions.${index}.options.${optionIndex}`);
                                        return (
                                        <div key={optionIndex} className="flex items-center gap-2 cursor-pointer p-1 rounded" onClick={(e) => {
                                            const tag = (e.target as HTMLElement).tagName;
                                            if (["INPUT", "BUTTON", "A", "SVG", "PATH"].includes(tag)) return;

                                            const optionVal = optionValue;
                                            if (isMultiChoice) {
                                                const currentAnswers = correctAnswersField.value || [];
                                                if (currentAnswers.includes(optionVal)) {
                                                    correctAnswersField.onChange(currentAnswers.filter((a) => a !== optionVal));
                                                } else {
                                                    correctAnswersField.onChange([...currentAnswers, optionVal]);
                                                }
                                            } else {
                                                correctAnswersField.onChange([optionVal]);
                                            }
                                        }}>
                                            {isMultiChoice ? (
                                                <Checkbox
                                                    checked={correctAnswersField.value?.includes(optionValue)}
                                                    onCheckedChange={(checked) => {
                                                        const currentAnswers = correctAnswersField.value || [];
                                                        if (checked) {
                                                            correctAnswersField.onChange([...currentAnswers, optionValue]);
                                                        } else {
                                                            correctAnswersField.onChange(currentAnswers.filter((a) => a !== optionValue));
                                                        }
                                                    }}
                                                />
                                            ) : (
                                                <RadioGroupItem value={optionValue} />
                                            )}
                                            
                                            <Input 
                                                {...register(`questions.${index}.options.${optionIndex}`)}
                                            />
                                            <Button type="button" variant="ghost" size="icon" onClick={() => {
                                                const currentOptions = getValues(`questions.${index}.options`) || [];
                                                const optionToRemove = currentOptions[optionIndex];
                                                const newOptions = currentOptions.filter((_:any, i:number) => i !== optionIndex);
                                                
                                                const currentCorrectAnswers = getValues(`questions.${index}.correctAnswers`) || [];
                                                const newCorrectAnswers = currentCorrectAnswers.filter((ans: string) => ans !== optionToRemove);
                                                
                                                setValue(`questions.${index}.options`, newOptions, { shouldDirty: true });
                                                setValue(`questions.${index}.correctAnswers`, newCorrectAnswers, { shouldDirty: true });
                                            }}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    )})}
                                </RadioGroup>
                            )}
                        />
                         {errors.questions?.[index]?.correctAnswers && <p className="text-sm text-destructive">{errors.questions?.[index]?.correctAnswers?.message}</p>}
                         <Button type="button" variant="outline" size="sm" onClick={() => {
                             const currentOptions = getValues(`questions.${index}.options`) || [];
                             const newOptions = [...currentOptions, ``];
                             setValue(`questions.${index}.options`, newOptions, {shouldDirty: true});
                         }}>
                            <Plus className="mr-2 h-4 w-4" /> Add Option
                        </Button>
                    </div>
                </div>
              </Card>
            )})}
            <Button type="button" variant="secondary" onClick={() => append({ question: '', options: ['', ''], correctAnswers: [], type: 'MCQ single' })}>
              <Plus className="mr-2 h-4 w-4" /> Add Question
            </Button>
            {errors.questions && !errors.questions.root && (
                <p className="text-sm text-destructive">{errors.questions.message}</p>
            )}
             {errors.questions?.root && (
                <p className="text-sm text-destructive">{errors.questions.root.message}</p>
            )}
          </div>

        </CardContent>
        <CardFooter className="flex justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onBack} type="button">
              <ArrowLeft className="mr-2" />
              Back
            </Button>
            {isManual ? (
              <Button type="button" variant="ghost" onClick={onClear}>
                Clear
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={onRegenerate} disabled={isRegenerating}>
                {isRegenerating ? <Loader2 className="mr-2 animate-spin" /> : null}
                Regenerate
              </Button>
            )}
          </div>
          <SubmitButton />
        </CardFooter>
      </Card>
    </form>
  );
}
