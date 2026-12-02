import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest, { params }: { params: any }) {
  try {
    const { attemptId } = await params;
    if (!attemptId) {
      return NextResponse.json({ error: 'Missing attemptId' }, { status: 400 });
    }

    const supabase = createClient();

    // Fetch attempt with participant info
    const { data: attempt, error: attemptError } = await supabase
      .from('attempts')
      .select('id, score, submitted_at, participant_id, quiz_id, participants(name,email)')
      .eq('id', attemptId)
      .single();

    if (attemptError || !attempt) {
      return NextResponse.json({ error: attemptError?.message || 'Attempt not found' }, { status: 404 });
    }

    // Fetch answers with related question info
    const { data: answers, error: answersError } = await supabase
      .from('answers')
      .select('id, selected_options, is_correct, questions(question_text, question_type, options)')
      .eq('attempt_id', attemptId)
      .order('id', { ascending: true });

    if (answersError) {
      return NextResponse.json({ error: answersError.message || 'Failed to fetch answers' }, { status: 500 });
    }

    // Map answers to a nicer shape
    const mapped = (answers || []).map((a: any) => ({
      id: a.id,
      selectedOptions: a.selected_options,
      isCorrect: a.is_correct,
      question: {
        text: a.questions?.question_text,
        type: a.questions?.question_type,
        options: a.questions?.options,
      },
    }));

    return NextResponse.json({ attempt, answers: mapped });
  } catch (e: any) {
    console.error('Attempt fetch error', e);
    return NextResponse.json({ error: e.message || 'Failed to fetch attempt' }, { status: 500 });
  }
}