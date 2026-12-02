import { CreateQuizForm } from '@/components/create-quiz/create-quiz-form';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export default async function CreateQuizPage() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/auth/login');
    }

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-3xl font-bold font-headline">Create a New Quiz</h1>
                <p className="text-muted-foreground">
                    Generate questions using AI from a topic, prompt, or document.
                </p>
            </div>
            <CreateQuizForm teacherId={user.id} />
        </div>
    );
}
