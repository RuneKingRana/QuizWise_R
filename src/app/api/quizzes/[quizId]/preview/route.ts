import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest, { params }: { params: any }) {
  try {
    const { quizId } = await params;
    if (!quizId) return NextResponse.json({ error: 'Missing quizId' }, { status: 400 });

    const supabase = createClient();

    const { data: questions, error } = await supabase
      .from('questions')
      .select('id, question_text, question_type, options')
      .eq('quiz_id', quizId)
      .order('id', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message || 'Failed to fetch questions' }, { status: 500 });
    }

    const mapped = (questions || []).map((q: any) => ({
      id: q.id,
      question: q.question_text,
      type: q.question_type,
      options: q.options,
    }));

    return NextResponse.json({ questions: mapped });
  } catch (e: any) {
    console.error('Quiz preview error', e);
    return NextResponse.json({ error: e.message || 'Failed to fetch preview' }, { status: 500 });
  }
}