-- Create custom types (enums)
CREATE TYPE public.quiz_mode AS ENUM ('timed', 'live', 'practice');
CREATE TYPE public.question_type AS ENUM ('MCQ single', 'multiple correct', 'True/False', 'Short Answer', 'Image-based');

-- Create profiles table to store public user data
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Function to create a profile for a new user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email)
    VALUES (new.id, new.email);
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function on new user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
    
-- Enable RLS for profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Create quizzes table
CREATE TABLE public.quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    quiz_mode public.quiz_mode NOT NULL DEFAULT 'practice',
    time_limit INT, -- in seconds, null for no limit
    time_per_question BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for quizzes table
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;

-- Policies for quizzes
CREATE POLICY "Teachers can manage their own quizzes" ON public.quizzes
    FOR ALL USING (auth.uid() = teacher_id);
CREATE POLICY "Anyone can view active quizzes" ON public.quizzes
    FOR SELECT USING (is_active = TRUE);

-- Create questions table
CREATE TABLE public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type public.question_type NOT NULL,
    -- options format: [{"text": "Option A", "is_correct": true}, ...]
    options JSONB NOT NULL,
    image_url TEXT
);

-- Enable RLS for questions table
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- Policies for questions
CREATE POLICY "Teachers can manage questions for their own quizzes" ON public.questions
    FOR ALL USING (EXISTS (
        SELECT 1 FROM public.quizzes WHERE id = quiz_id AND teacher_id = auth.uid()
    ));
CREATE POLICY "Participants can view questions of active quizzes" ON public.questions
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM public.quizzes WHERE id = quiz_id AND is_active = TRUE
    ));
    
-- Create participants table
CREATE TABLE public.participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (quiz_id, email)
);

-- Enable RLS for participants table
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;

-- Policies for participants
CREATE POLICY "Teachers can view participants of their own quizzes" ON public.participants
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM public.quizzes WHERE id = quiz_id AND teacher_id = auth.uid()
    ));
CREATE POLICY "Anyone can create a participant entry for an active quiz" ON public.participants
    FOR INSERT WITH CHECK (EXISTS (
        SELECT 1 FROM public.quizzes WHERE id = quiz_id AND is_active = TRUE
    ));
    
-- Create attempts table
CREATE TABLE public.attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
    score INT NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for attempts table
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;

-- Policies for attempts
CREATE POLICY "Teachers can view attempts for their quizzes" ON public.attempts
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM public.quizzes q JOIN public.participants p ON q.id = p.quiz_id
        WHERE p.id = participant_id AND q.teacher_id = auth.uid()
    ));
-- Note: Inserting into attempts should be handled by a secure server-side function
-- to prevent cheating. For now, we'll allow insert for authenticated users who are participants.
-- A better approach would be to create a JWT for the participant upon entry.
CREATE POLICY "Participants can create their own attempts" ON public.attempts
    FOR INSERT WITH CHECK (EXISTS (
        SELECT 1 FROM public.participants WHERE id = participant_id 
        -- This check is weak. It should be based on a participant-specific auth token.
        -- For this project, we'll assume a logged in state for the participant after name/email entry.
    ));

-- Create answers table
CREATE TABLE public.answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    selected_options JSONB NOT NULL,
    is_correct BOOLEAN NOT NULL
);

-- Enable RLS for answers table
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

-- Policies for answers
CREATE POLICY "Teachers can view answers for their quizzes" ON public.answers
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM public.quizzes q
        JOIN public.participants p ON q.id = p.quiz_id
        JOIN public.attempts a ON p.id = a.participant_id
        WHERE a.id = attempt_id AND q.teacher_id = auth.uid()
    ));
CREATE POLICY "Participants can submit answers for their own attempts" ON public.answers
    FOR INSERT WITH CHECK (EXISTS (
        SELECT 1 FROM public.attempts
        -- As with attempts, this needs a stronger auth check in a real app.
        WHERE id = attempt_id
    ));
