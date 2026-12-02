'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const settingsSchema = z.object({
  id: z.string().uuid(),
  is_active: z.boolean(),
  quiz_mode: z.enum(['practice', 'timed', 'live']),
  time_limit: z.coerce.number().min(0).optional().nullable(),
});

export async function updateQuizSettings(prevState: any, formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return {
      message: 'You must be logged in to update quiz settings.',
      errors: { _form: ['Unauthorized'] },
    };
  }

  const rawData = {
    id: formData.get('quizId'),
    is_active: formData.get('is_active') === 'true',
    quiz_mode: formData.get('quiz_mode'),
    time_limit: formData.get('time_limit') || null,
  };

  const validatedFields = settingsSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      message: 'Invalid data',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { id, is_active, quiz_mode, time_limit } = validatedFields.data;

  const { error } = await supabase
    .from('quizzes')
    .update({ is_active, quiz_mode, time_limit: time_limit === 0 ? null : time_limit })
    .eq('id', id)
    .eq('teacher_id', user.id);

  if (error) {
    return {
      message: 'Failed to update settings.',
      errors: { _form: [error.message] },
    };
  }
  
  revalidatePath(`/dashboard/quiz/${id}`);
  
  return {
    message: 'Settings updated successfully.',
  };
}
