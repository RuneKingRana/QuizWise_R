import { redirect } from 'next/navigation';
import PracticeGenerator from '@/components/practice/practice-generator';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function PracticePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return redirect('/auth/login');
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PracticeGenerator />
    </div>
  );
}