-- Add the quiz_id column to the attempts table if it doesn't exist.
ALTER TABLE public.attempts
ADD COLUMN IF NOT EXISTS quiz_id uuid;

-- Add the foreign key constraint to link attempts to quizzes.
-- This is wrapped in a DO block to prevent errors if the constraint already exists.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'attempts_quiz_id_fkey'
  ) THEN
    ALTER TABLE public.attempts
    ADD CONSTRAINT attempts_quiz_id_fkey
    FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;
  END IF;
END;
$$;
