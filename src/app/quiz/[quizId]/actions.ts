'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { cookies, headers } from 'next/headers';
import type { Database } from '@/lib/types';
import { isHttpsFromHeaders, withIframeCookieOptions } from '@/lib/supabase/cookie-options';

const joinSchema = z.object({
  quizId: z.string().uuid(),
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Invalid email address.'),
});

export async function joinQuiz(prevState: any, formData: FormData) {
  const supabase = createClient();
  const rawData = Object.fromEntries(formData.entries());
  const validated = joinSchema.safeParse(rawData);

  if (!validated.success) {
    return {
      message: 'Invalid data',
      errors: validated.error.flatten().fieldErrors,
    };
  }

  const { quizId, name, email } = validated.data;

  // Check for duplicate participant
  const { data: existingParticipant, error: existingError } = await supabase
    .from('participants')
    .select('id')
    .eq('quiz_id', quizId)
    .eq('email', email)
    .single();

  if (existingParticipant) {
    // If they already have an attempt for this quiz, disallow another attempt
    const { data: existingAttempt } = await supabase
      .from('attempts')
      .select('id')
      .eq('participant_id', existingParticipant.id)
      .eq('quiz_id', quizId)
      .single();

    if (existingAttempt) {
      // Inform the UI that this email has already completed the quiz
      return { message: 'A participant with this email has already completed the quiz and cannot attempt again.', errors: { _form: ['already_attempted'] } };
    }

    // Re-set cookie in case it expired, and redirect to take quiz
    const cookieStore = await cookies();
    const isHttps = isHttpsFromHeaders(await headers());
    cookieStore.set(
      `quiz_participant_${quizId}`,
      JSON.stringify({ id: existingParticipant.id, name }),
      withIframeCookieOptions(
        {
          httpOnly: true,
          path: `/quiz/${quizId}`,
          maxAge: 60 * 60 * 24, // 24 hours
        },
        isHttps
      ) as any
    );

    return redirect(`/quiz/${quizId}/take`);
  }

  // Create new participant
  const { data: participant, error } = await supabase
    .from('participants')
    .insert({ quiz_id: quizId, name, email })
    .select('id, name')
    .single();

  if (error) {
    return { message: 'Could not join quiz.', errors: { _form: [error.message] } };
  }
  
  // Set cookie for participant session
  const cookieStore = await cookies();
  const isHttps = isHttpsFromHeaders(await headers());
  cookieStore.set(
    `quiz_participant_${quizId}`,
    JSON.stringify({ id: participant.id, name: participant.name }),
    withIframeCookieOptions(
      {
        httpOnly: true,
        path: `/quiz/${quizId}`,
        maxAge: 60 * 60 * 24, // 24 hours
      },
      isHttps
    ) as any
  );

  redirect(`/quiz/${quizId}/take`);
}


type QuestionWithOptions = Database['public']['Tables']['questions']['Row'];
type QuestionOptions = QuestionWithOptions['options'];

export async function submitQuiz(quizId: string, participantId: string, answers: Record<string, string[]>) {
    const supabase = createClient();

    // Prevent duplicate submissions
    const { data: existingAttempt } = await supabase
      .from('attempts')
      .select('id')
      .eq('participant_id', participantId)
      .eq('quiz_id', quizId)
      .single();

    if (existingAttempt) {
      throw new Error('You have already submitted this quiz.');
    }

    // Fetch questions with correct answers embedded in the options JSONB column
    const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id, options, question_type')
        .eq('quiz_id', quizId);

    if (questionsError || !questions) {
        throw new Error('Could not fetch quiz questions.');
    }

    // Grade the quiz
    let score = 0;
    const answerInserts = [];

    for (const q of questions) {
        const userAnswersRaw = answers[q.id] || [];
        // The options column now contains both options and correctAnswers
        const questionData = q.options as unknown as { options: string[], correctAnswers: string[] };
        const correctAnswers = questionData.correctAnswers || [];

        let isCorrect = false;
        let userAnswers = userAnswersRaw;

        if (q.question_type === 'Short Answer') {
          // For short answer, convert user's answer to lowercase for comparison
          userAnswers = userAnswersRaw.map(ans => ans.toLowerCase());
          // correctAnswers are already stored in lowercase
          isCorrect = userAnswers[0] === correctAnswers[0];
        } else {
          // For other types, sort both arrays to ensure order doesn't matter for comparison
          isCorrect = userAnswers.length === correctAnswers.length && 
                      [...userAnswers].sort().join(',') === [...correctAnswers].sort().join(',');
        }
        
        if (isCorrect) {
            score++;
        }

        answerInserts.push({
            attempt_id: '', // Placeholder, will be updated after attempt is created
            question_id: q.id,
            selected_options: userAnswers,
            is_correct: isCorrect,
        });
    }

    const finalScore = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

    // Insert attempt
    const { data: attempt, error: attemptError } = await supabase
        .from('attempts')
        .insert({
            participant_id: participantId,
            score: finalScore,
            quiz_id: quizId
        })
        .select('id')
        .single();
    
    if (attemptError) {
        console.error("Attempt Insert Error:", attemptError);
        throw new Error(`Could not save your attempt: ${attemptError.message}`);
    }

    // Add the new attempt_id to each answer and insert them
    const finalAnswerInserts = answerInserts.map(a => ({ ...a, attempt_id: attempt.id }));
    const { error: answersError } = await supabase.from('answers').insert(finalAnswerInserts);

    if (answersError) {
        console.error("Answers Insert Error:", answersError);
        // Optional: roll back attempt insertion if answers fail
        await supabase.from('attempts').delete().eq('id', attempt.id);
        throw new Error(`Could not save your answers: ${answersError.message}`);
    }

    // Use a unique cookie name for the result
    const cookieStore = await cookies();
    const isHttps = isHttpsFromHeaders(await headers());
    cookieStore.set(
      `quiz_result_${quizId}_${participantId}`,
      String(finalScore),
      withIframeCookieOptions(
        {
          path: `/quiz/${quizId}`,
          maxAge: 60 * 60, // 1 hour
        },
        isHttps
      ) as any
    );
    
    return { score: finalScore };
}
