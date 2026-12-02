-- Consolidated schema for Quizwise
-- This file merges sql/schema.sql, database.sql, and migration.sql into a single idempotent script.
-- It tries to be safe to re-run by checking for existing types/objects before creating them.

BEGIN;

-- ===========================
-- ENUM types (create if missing)
-- ===========================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'quiz_mode') THEN
    CREATE TYPE public.quiz_mode AS ENUM ('practice', 'timed', 'live');
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'question_type') THEN
    CREATE TYPE public.question_type AS ENUM (
      'MCQ single',
      'multiple correct',
      'True/False',
      'Short Answer',
      'Image-based'
    );
  ELSE
    -- Ensure the enum contains the union of known values. Adding missing enum labels if necessary.
    -- Note: adding enum labels is allowed with ALTER TYPE ... ADD VALUE IF NOT EXISTS from PG 15+.
    BEGIN
      ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'Image-based';
    EXCEPTION WHEN OTHERS THEN
      -- ignore (older PG versions may not support IF NOT EXISTS for ADD VALUE)
    END;
  END IF;
END$$;

-- ===========================
-- profiles table
-- ===========================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Make sure trigger function for new users exists (replaceable)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: drop and recreate to ensure idempotency
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Enable RLS and policies for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- ===========================
-- quizzes table
-- ===========================
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  quiz_mode public.quiz_mode NOT NULL DEFAULT 'practice',
  time_limit INT, -- in seconds, null for no limit
  time_per_question BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- add FK to profiles if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'quizzes_teacher_id_fkey'
  ) THEN
    ALTER TABLE public.quizzes
      ADD CONSTRAINT quizzes_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END$$;

ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers can manage their own quizzes" ON public.quizzes;
CREATE POLICY "Teachers can manage their own quizzes" ON public.quizzes
  FOR ALL USING (auth.uid() = teacher_id);

DROP POLICY IF EXISTS "Anyone can view active quizzes" ON public.quizzes;
CREATE POLICY "Anyone can view active quizzes" ON public.quizzes
  FOR SELECT USING (is_active = TRUE);

-- ===========================
-- questions table
-- ===========================
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL,
  question_text TEXT NOT NULL,
  question_type public.question_type NOT NULL,
  options JSONB NOT NULL,
  image_url TEXT
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'questions_quiz_id_fkey'
  ) THEN
    ALTER TABLE public.questions
      ADD CONSTRAINT questions_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;
  END IF;
END$$;

ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers can manage questions for their own quizzes" ON public.questions;
CREATE POLICY "Teachers can manage questions for their own quizzes" ON public.questions
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.quizzes WHERE id = quiz_id AND teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Participants can view questions of active quizzes" ON public.questions;
CREATE POLICY "Participants can view questions of active quizzes" ON public.questions
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.quizzes WHERE id = quiz_id AND is_active = TRUE
  ));

-- ===========================
-- participants table
-- ===========================
CREATE TABLE IF NOT EXISTS public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (quiz_id, email)
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'participants_quiz_id_fkey'
  ) THEN
    ALTER TABLE public.participants
      ADD CONSTRAINT participants_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;
  END IF;
END$$;

ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers can view participants of their own quizzes" ON public.participants;
CREATE POLICY "Teachers can view participants of their own quizzes" ON public.participants
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.quizzes WHERE id = quiz_id AND teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Anyone can create a participant entry for an active quiz" ON public.participants;
CREATE POLICY "Anyone can create a participant entry for an active quiz" ON public.participants
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.quizzes WHERE id = quiz_id AND is_active = TRUE
  ));

-- ===========================
-- attempts table
-- ===========================
CREATE TABLE IF NOT EXISTS public.attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL,
  -- quiz_id column may be added later by migration if needed
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  score INT NOT NULL
);

DO $$
BEGIN
  -- add quiz_id column if missing (migration step)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'attempts' AND column_name = 'quiz_id'
  ) THEN
    ALTER TABLE public.attempts ADD COLUMN quiz_id UUID;
  END IF;

  -- add FK from attempts.quiz_id to quizzes.id (if not exists)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'attempts_quiz_id_fkey'
  ) THEN
    ALTER TABLE public.attempts
      ADD CONSTRAINT attempts_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;
  END IF;

  -- add FK from attempts.participant_id to participants.id (if not exists)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'attempts_participant_id_fkey'
  ) THEN
    ALTER TABLE public.attempts
      ADD CONSTRAINT attempts_participant_id_fkey FOREIGN KEY (participant_id) REFERENCES public.participants(id) ON DELETE CASCADE;
  END IF;
END$$;

ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers can view attempts for their quizzes" ON public.attempts;
CREATE POLICY "Teachers can view attempts for their quizzes" ON public.attempts
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.quizzes q JOIN public.participants p ON q.id = p.quiz_id
    WHERE p.id = participant_id AND q.teacher_id = auth.uid()
  ));

-- Note: Inserting into attempts should be handled by a secure server-side function to prevent cheating.
DROP POLICY IF EXISTS "Participants can create their own attempts" ON public.attempts;
CREATE POLICY "Participants can create their own attempts" ON public.attempts
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.participants WHERE id = participant_id
  ));

-- ===========================
-- answers table
-- ===========================
CREATE TABLE IF NOT EXISTS public.answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL,
  question_id UUID NOT NULL,
  selected_options JSONB NOT NULL,
  is_correct BOOLEAN NOT NULL
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'answers_attempt_id_fkey'
  ) THEN
    ALTER TABLE public.answers ADD CONSTRAINT answers_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES public.attempts(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'answers_question_id_fkey'
  ) THEN
    ALTER TABLE public.answers ADD CONSTRAINT answers_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE CASCADE;
  END IF;
END$$;

ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers can view answers for their quizzes" ON public.answers;
CREATE POLICY "Teachers can view answers for their quizzes" ON public.answers
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.quizzes q
    JOIN public.participants p ON q.id = p.quiz_id
    JOIN public.attempts a ON p.id = a.participant_id
    WHERE a.id = attempt_id AND q.teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Participants can submit answers for their own attempts" ON public.answers;
CREATE POLICY "Participants can submit answers for their own attempts" ON public.answers
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.attempts WHERE id = attempt_id
  ));

-- ===========================
-- Grants and privileges
-- ===========================
GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;

GRANT ALL ON TABLE public.profiles TO anon;
GRANT ALL ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.quizzes TO anon;
GRANT ALL ON TABLE public.quizzes TO authenticated;
GRANT ALL ON TABLE public.quizzes TO service_role;
GRANT ALL ON TABLE public.questions TO anon;
GRANT ALL ON TABLE public.questions TO authenticated;
GRANT ALL ON TABLE public.questions TO service_role;
GRANT ALL ON TABLE public.participants TO anon;
GRANT ALL ON TABLE public.participants TO authenticated;
GRANT ALL ON TABLE public.participants TO service_role;
GRANT ALL ON TABLE public.attempts TO anon;
GRANT ALL ON TABLE public.attempts TO authenticated;
GRANT ALL ON TABLE public.attempts TO service_role;
GRANT ALL ON TABLE public.answers TO anon;
GRANT ALL ON TABLE public.answers TO authenticated;
GRANT ALL ON TABLE public.answers TO service_role;

-- Grant execute on function
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO anon;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- Optional: sequences privileges (if any sequences were created outside of UUID PKs)
-- (No manual sequence adjustments are required when using gen_random_uuid())

COMMIT;
