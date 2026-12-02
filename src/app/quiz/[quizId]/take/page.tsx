import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { QuizTakingForm } from '@/components/quiz/quiz-taking-form';

type QuestionWithOptions = {
    id: string;
    question_text: string;
    question_type: string;
    options: string[]; // This will be the shuffled, combined list for the UI
};

function shuffle(array: any[]) {
    // Copy the array to avoid modifying the original
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}
  

export default async function TakeQuizPage({
  params,
}: {
  params: { quizId: string };
}) {
  const cookieStore = await cookies();
  const supabase = createClient();

  const { quizId } = await params;
  const participantCookie = cookieStore.get(`quiz_participant_${quizId}`);
  if (!participantCookie) {
    return redirect(`/quiz/${quizId}`);
  }
  
  const participant: { id: string; name: string } = JSON.parse(participantCookie.value);

  // Check if already attempted
  const { data: attempt } = await supabase
    .from('attempts')
    .select('id')
    .eq('quiz_id', quizId)
    .eq('participant_id', participant.id)
    .maybeSingle();

  if (attempt) {
    return redirect(`/quiz/${quizId}/results`);
  }


  const { data: quiz, error: quizError } = await supabase
    .from('quizzes')
    .select('id, title, time_limit, quiz_mode')
    .eq('id', quizId)
    .single();

  if (quizError || !quiz) {
    return notFound();
  }

  const { data: questionsFromDb, error: questionsError } = await supabase
    .from('questions')
    .select('id, question_text, options, question_type')
    .eq('quiz_id', quizId);

  if (questionsError || !questionsFromDb) {
    return notFound();
  }

  // Randomize questions and their options for the participant
  const randomizedQuestions: QuestionWithOptions[] = shuffle(questionsFromDb).map((q: any) => {
    const questionData = q.options as { options: string[], correctAnswers: string[] };
    
    // Combine options and correctAnswers into a single array of unique values
    const allOptionsSet = new Set([...(questionData.options || []), ...(questionData.correctAnswers || [])]);
    const allOptions = Array.from(allOptionsSet);

    return {
        id: q.id,
        question_text: q.question_text,
        question_type: q.question_type,
        options: shuffle(allOptions), // Shuffle the unique options
    }
  });


  return <QuizTakingForm quiz={quiz} questions={randomizedQuestions} participant={participant} />;
}
