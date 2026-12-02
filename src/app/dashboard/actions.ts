
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function deleteQuiz(quizId: string) {
    const supabase = createClient();

    // Check if the user is the owner of the quiz
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return { error: 'You must be logged in to delete a quiz.' };
    }

    const { data: quiz, error: quizError } = await supabase
        .from('quizzes')
        .select('teacher_id')
        .eq('id', quizId)
        .single();
    
    if (quizError || !quiz) {
        return { error: 'Quiz not found.' };
    }

    if (quiz.teacher_id !== user.id) {
        return { error: 'You are not authorized to delete this quiz.' };
    }

    // Delete the quiz. Cascading deletes in the database will handle related data.
    const { error: deleteError } = await supabase.from('quizzes').delete().eq('id', quizId);

    if (deleteError) {
        return { error: `Failed to delete quiz: ${deleteError.message}` };
    }

    revalidatePath('/dashboard');
    return { success: true };
}


export async function toggleQuizStatus(quizId: string, currentState: boolean) {
    const supabase = createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return { error: 'You must be logged in to modify a quiz.' };
    }

    const { error } = await supabase
        .from('quizzes')
        .update({ is_active: !currentState })
        .eq('id', quizId)
        .eq('teacher_id', user.id);

    if (error) {
        return { error: `Failed to update quiz status: ${error.message}` };
    }

    revalidatePath('/dashboard');
    return { success: true };
}
