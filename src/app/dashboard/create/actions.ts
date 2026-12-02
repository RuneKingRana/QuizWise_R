'use server';

import { z } from 'zod';
import {
  generateQuizQuestions,
  GenerateQuizQuestionsInput,
  GenerateQuizQuestionsOutput,
} from '@/ai/flows/generate-quiz-questions';
import {
  extractQuestionsFromFile,
  ExtractQuestionsFromFileInput,
  ExtractQuestionsFromFileOutput,
} from '@/ai/flows/extract-questions-from-file';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

const questionSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).optional(),
  correctAnswers: z.array(z.string()).optional(),
  type: z.string().optional(),
});

const formSchema = z.object({
  title: z.string().min(1, 'Title is required.'),
  description: z.string().optional(),
  questions: z.array(questionSchema).min(1, 'At least one question is required.'),
  teacherId: z.string().uuid(),
});

export type FormState = {
  message: string;
  errors?: {
    title?: string[];
    description?: string[];
    questions?: string[];
    _form?: string[];
  };
  success?: boolean;
};

export async function createQuiz(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const supabase = createClient();

  const rawData = {
    title: formData.get('title'),
    description: formData.get('description'),
    questions: JSON.parse(formData.get('questions') as string || '[]'),
    teacherId: formData.get('teacherId'),
  };

  const validatedFields = formSchema.safeParse(rawData);

  if (!validatedFields.success) {
    console.error('Validation Errors:', validatedFields.error.flatten().fieldErrors);
    return {
      message: 'Validation failed. Please check the fields.',
      errors: validatedFields.error.flatten().fieldErrors,
      success: false,
    };
  }

  const { title, description, questions, teacherId } = validatedFields.data;
  
  // Insert quiz
  const { data: quiz, error: quizError } = await supabase
    .from('quizzes')
    .insert({
      title,
      description,
      teacher_id: teacherId,
    })
    .select('id')
    .single();

  if (quizError) {
    console.error('Quiz Insert Error:', quizError);
    return {
      message: 'Failed to create quiz.',
      errors: { _form: [quizError.message] },
      success: false,
    };
  }

  // Insert questions
  const questionInserts = questions.map((q) => {
    let correctAnswers = q.correctAnswers ?? [];
    // For short answer, convert correct answer to lowercase before saving
    if (q.type === 'Short Answer') {
      correctAnswers = correctAnswers.map(ans => ans.toLowerCase());
    }

    return {
      quiz_id: quiz.id,
      question_text: q.question,
      options: { // Storing options and correct answers in a single JSONB column
          options: q.options ?? [],
          correctAnswers: correctAnswers,
      },
      question_type: q.type || 'MCQ single',
    }
  });
  
  const { error: questionsError } = await supabase
    .from('questions')
    .insert(questionInserts);

  if (questionsError) {
    console.error('Questions Insert Error:', questionsError);
    // Optionally, delete the quiz if questions fail to insert
    await supabase.from('quizzes').delete().eq('id', quiz.id);
    return {
      message: 'Failed to save questions.',
      errors: { _form: [questionsError.message] },
      success: false,
    };
  }
  
  revalidatePath('/dashboard');
  redirect('/dashboard');
}


export async function generateQuestionsAction(
  input: GenerateQuizQuestionsInput
): Promise<GenerateQuizQuestionsOutput | { error: string }> {
  try {
    const output = await generateQuizQuestions(input);
    return output;
  } catch (e: any) {
    return { error: e.message || 'Failed to generate questions.' };
  }
}

export async function extractQuestionsAction(
  input: ExtractQuestionsFromFileInput
): Promise<ExtractQuestionsFromFileOutput | { error: string }> {
  try {
    const output = await extractQuestionsFromFile(input);
    return output;
  } catch (e: any) {
    return { error: e.message || 'Failed to extract questions.' };
  }
}
