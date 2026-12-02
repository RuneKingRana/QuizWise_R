import { NextRequest, NextResponse } from 'next/server';
import { decryptPayload } from '@/lib/encrypt';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, answers } = body;
    if (!token) return NextResponse.json({ error: 'Missing token' }, { status: 400 });

    const payload = decryptPayload(token);

    const now = Date.now();
    if (payload.expiresAt && now > payload.expiresAt) {
      return NextResponse.json({ error: 'Token expired' }, { status: 400 });
    }

    const questions: any[] = payload.questions || [];

    // Grade
    const results = questions.map((q) => {
      const correct = q.correctAnswers || [];
      const userAnswer = answers[q.question] ?? null; // answers keyed by question text in client
      const isCorrect = gradeQuestion(q, userAnswer);
      return {
        question: q.question,
        type: q.type || 'MCQ single',
        options: q.options || [],
        correctAnswers: correct,
        userAnswer,
        isCorrect,
      };
    });

    const score = results.filter(r => r.isCorrect).length;

    return NextResponse.json({ results, score, total: results.length });
  } catch (e: any) {
    console.error('Practice grade error', e);
    return NextResponse.json({ error: e.message || 'Failed to grade' }, { status: 500 });
  }
}

function normalizeAnswer(a: any) {
  if (a == null) return '';
  if (Array.isArray(a)) return a.map(String).map(s => s.trim().toLowerCase()).join('|');
  return String(a).trim().toLowerCase();
}

function gradeQuestion(q: any, userAnswer: any) {
  const correct = q.correctAnswers || [];
  if (!userAnswer) return false;

  if (q.type === 'Short Answer') {
    return normalizeAnswer(userAnswer) === normalizeAnswer(correct[0]);
  }

  if (q.type === 'True/False') {
    return normalizeAnswer(userAnswer) === normalizeAnswer(correct[0]);
  }

  // MCQ single or multiple correct
  if (Array.isArray(userAnswer)) {
    const normalizedUser = userAnswer.map(String).map(s => s.trim().toLowerCase()).sort();
    const normalizedCorrect = correct.map(String).map((s: string) => s.trim().toLowerCase()).sort();
    return JSON.stringify(normalizedUser) === JSON.stringify(normalizedCorrect);
  }

  return normalizeAnswer(userAnswer) === normalizeAnswer(correct[0]);
}