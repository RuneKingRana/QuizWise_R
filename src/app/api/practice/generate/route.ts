import { NextRequest, NextResponse } from 'next/server';
import { extractQuestionsFromFile } from '@/ai/flows/extract-questions-from-file';
import { generateQuizQuestions } from '@/ai/flows/generate-quiz-questions';
import { encryptPayload } from '@/lib/encrypt';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    let questionsWithAnswers: any[] = [];

    if (body.method === 'file') {
      const { fileDataUri, fileType, numQuestions = 10, difficulty = 'medium', questionType = 'All' } = body;
      console.log('Extracting questions from file with params:', { fileType, numQuestions, difficulty, questionType });
      const out = await extractQuestionsFromFile({ fileDataUri, fileType, numQuestions, difficulty, questionType });
      questionsWithAnswers = out.questions.map((q: any) => ({ ...q, type: q.type || 'MCQ single' }));
    } else {
      const { topicOrPrompt, numQuestions, difficulty, questionType } = body;
      const out = await generateQuizQuestions({ topicOrPrompt, numQuestions, difficulty, questionType, excludeQuestions: body.excludeQuestions || [] });
      questionsWithAnswers = out.questions;
    }

    // Build payload with answers; include metadata
    const now = Date.now();
    const expiresAt = now + 1000 * 60 * 60; // 1 hour
    const payload = { questions: questionsWithAnswers, createdAt: now, expiresAt, nonce: cryptoNonce() };

    const token = encryptPayload(payload);

    // Prepare display-only quiz (strip correctAnswers)
    const quizForDisplay = questionsWithAnswers.map((q: any) => ({ question: q.question, options: q.options || [], type: q.type || 'MCQ single' }));

    return NextResponse.json({ quiz: quizForDisplay, token, expiresAt });
  } catch (e: any) {
    console.error('Practice generation error', e);
    return NextResponse.json({ error: e.message || 'Failed to generate' }, { status: 500 });
  }
}

function cryptoNonce() {
  // Simple random nonce
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}