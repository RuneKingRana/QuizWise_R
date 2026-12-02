'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import {
  generateQuestionsAction,
  extractQuestionsAction,
} from '@/app/dashboard/create/actions';
import { GenerateQuizQuestionsOutput } from '@/ai/flows/generate-quiz-questions';
import { ExtractQuestionsFromFileOutput } from '@/ai/flows/extract-questions-from-file';

import { Step1_ChooseMethod } from './step-1-choose-method';
import { Step2_DefineQuiz } from './step-2-define-quiz';
import { Step3_Review } from './step-3-review';

type GenerationMethod = 'topic' | 'prompt' | 'file' | 'manual';

const questionSchema = z.object({
  question: z.string().min(1, 'Question text cannot be empty.'),
  options: z.array(z.string()).optional(),
  correctAnswers: z.array(z.string()).min(1, 'Each question must have at least one correct answer.'),
  type: z.string().optional(),
});

const formSchema = z.object({
    title: z.string().min(1, 'Title is required.'),
    description: z.string().optional(),
    questions: z.array(questionSchema).min(1, 'A quiz must have at least one question.'),
});


export type QuizFormValues = z.infer<typeof formSchema>;

export function CreateQuizForm({ teacherId }: { teacherId: string }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [generationMethod, setGenerationMethod] = useState<GenerationMethod>('topic');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store last generation params so we can regenerate with the same inputs
  const [lastGenParams, setLastGenParams] = useState<any | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenerateError, setRegenerateError] = useState<string | null>(null);

  const form = useForm<QuizFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      questions: [],
    },
  });

  const { setValue } = form;

  const handleMethodSelect = (method: GenerationMethod) => {
    setGenerationMethod(method);
    if (method === 'manual') {
      setValue('questions', [{ question: '', options: ['', ''], correctAnswers: [], type: 'MCQ single' }]);
      setCurrentStep(2);
    } else {
      setCurrentStep(1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleGeneration = async (values: any) => {
    setIsGenerating(true);
    setError(null);
    try {
      let result: GenerateQuizQuestionsOutput | ExtractQuestionsFromFileOutput | { error: string } | null = null;
      if (generationMethod === 'file') {
        const { fileDataUri, fileType, numQuestions, difficulty, questionType } = values;
        result = await extractQuestionsAction({ fileDataUri, fileType, numQuestions, difficulty, questionType });
        // Save the params so we can regenerate later
        setLastGenParams({ method: 'file', fileDataUri, fileType, numQuestions, difficulty, questionType });
      } else {
        const params = {
          topicOrPrompt: values.source,
          numQuestions: values.numQuestions,
          difficulty: values.difficulty,
          questionType: values.questionType,
        };
        result = await generateQuestionsAction(params);
        // Save the params so we can regenerate later
        setLastGenParams({ method: 'topicOrPrompt', ...params });
      }

      if (result && 'error' in result) {
        throw new Error(result.error);
      }
      
      if (result?.questions) {
        // Ensure that correctAnswers are always present in the options array
        const questionsWithFullOptions = result.questions.map(q => {
          const allOptions = new Set([...(q.options || []), ...(q.correctAnswers || [])]);
          return {
            ...q,
            options: Array.from(allOptions),
            correctAnswers: q.correctAnswers || [],
            type: ('type' in q ? (q.type as string) : 'MCQ single'),
          };
        });

        setValue('questions', questionsWithFullOptions, { shouldValidate: true });
        setCurrentStep(2);
      } else {
        throw new Error("AI didn't return any questions. Please try again.");
      }
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!lastGenParams) {
      setRegenerateError('No previous generation parameters found.');
      return;
    }

    setIsRegenerating(true);
    setRegenerateError(null);

    try {
      let result: GenerateQuizQuestionsOutput | ExtractQuestionsFromFileOutput | { error: string } | null = null;

      if (lastGenParams.method === 'file') {
        // For files, re-run the extraction with the same options
        result = await extractQuestionsAction({ fileDataUri: lastGenParams.fileDataUri, fileType: lastGenParams.fileType, numQuestions: lastGenParams.numQuestions, difficulty: lastGenParams.difficulty, questionType: lastGenParams.questionType });
      } else {
        // For prompt/topic regeneration, pass excludeQuestions to avoid repeating
        const excludeQuestions = (form.getValues().questions || []).map((q: any) => q.question);
        result = await generateQuestionsAction({
          topicOrPrompt: lastGenParams.topicOrPrompt,
          numQuestions: lastGenParams.numQuestions,
          difficulty: lastGenParams.difficulty,
          questionType: lastGenParams.questionType,
          excludeQuestions,
        });
      }

      if (result && 'error' in result) {
        throw new Error(result.error);
      }

      if (result?.questions) {
        const questionsWithFullOptions = result.questions.map(q => {
          const allOptions = new Set([...(q.options || []), ...(q.correctAnswers || [])]);
          return {
            ...q,
            options: Array.from(allOptions),
            correctAnswers: q.correctAnswers || [],
            type: ('type' in q ? (q.type as string) : 'MCQ single'),
          };
        });

        setValue('questions', questionsWithFullOptions, { shouldValidate: true });
      } else {
        throw new Error("AI didn't return any questions. Please try again.");
      }
    } catch (e: any) {
      setRegenerateError(e.message || 'Failed to regenerate questions.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const steps = [
    <Step1_ChooseMethod key="step1" onMethodSelect={handleMethodSelect} />,
    <Step2_DefineQuiz
      key="step2"
      method={generationMethod as any}
      onBack={handleBack}
      onGenerate={handleGeneration}
      isGenerating={isGenerating}
      error={error}
    />,
    <Step3_Review 
      key="step3"
      onBack={() => setCurrentStep(generationMethod === 'manual' ? 0 : 1)}
      teacherId={teacherId}
      onRegenerate={generationMethod === 'manual' ? undefined : handleRegenerate}
      isRegenerating={isRegenerating}
      regenerateError={regenerateError}
      isManual={generationMethod === 'manual'}
      onClear={() => {
        // Reset the entire form to default manual state
        form.reset({
          title: '',
          description: '',
          questions: [{ question: '', options: ['', ''], correctAnswers: [], type: 'MCQ single' }],
        });
        setCurrentStep(2);
        setError(null);
        setRegenerateError(null);
        setIsGenerating(false);
        setIsRegenerating(false);
        setLastGenParams(null);
      }}
    />
  ];

  return (
    <FormProvider {...form}>
        <AnimatePresence mode="wait">
            <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
            >
                {steps[currentStep]}
            </motion.div>
        </AnimatePresence>
    </FormProvider>
  );
}
