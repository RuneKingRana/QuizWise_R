import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Bot, Edit, BarChart } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { Icons } from '@/components/icons';

export default function Home() {
  return (
    <div className="flex flex-col min-h-dvh">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Icons.logo className="h-8 w-8 text-primary" />
          <span className="text-2xl font-bold font-headline text-foreground">
            QuizWise
          </span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Button variant="ghost" asChild>
            <Link href="/auth/login">Login</Link>
          </Button>
          <Button asChild>
            <Link href="/auth/signup">Get Started</Link>
          </Button>
        </nav>
      </header>

      <main className="flex-grow">
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl md:text-6xl font-extrabold font-headline tracking-tight text-foreground">
              Create Engaging Quizzes in Minutes with{' '}
              <span className="text-primary">AI</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              QuizWise leverages artificial intelligence to help you build, share, and analyze quizzes effortlessly. From topic generation to automated grading, we've got you covered.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/auth/signup">Create Your First Quiz</Link>
              </Button>
            </div>
          </div>
        </section>

        <section id="features" className="bg-card/50 py-20 md:py-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold font-headline text-foreground">
                Powerful Features for Modern Educators
              </h2>
              <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
                Everything you need to create dynamic learning experiences and assess knowledge effectively.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <FeatureCard
                icon={<Bot className="h-8 w-8 text-primary" />}
                title="AI Question Generation"
                description="Generate diverse questions from a topic, a detailed prompt, or even an uploaded document (PDF, image, etc.)."
              />
              <FeatureCard
                icon={<Edit className="h-8 w-8 text-primary" />}
                title="Full Customization"
                description="Easily edit AI-generated questions, set timers, and choose from multiple quiz modes like live competition or practice."
              />
              <FeatureCard
                icon={<CheckCircle2 className="h-8 w-8 text-primary" />}
                title="Seamless Participation"
                description="Participants join via a simple link—no sign-up required. Randomization of questions and answers ensures fairness."
              />
              <FeatureCard
                icon={<BarChart className="h-8 w-8 text-primary" />}
                title="Insightful Analytics"
                description="Get instant results with auto-grading. Dive deep into performance with a detailed dashboard and exportable reports."
              />
            </div>
          </div>
        </section>
        
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-24">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold font-headline text-foreground">From Idea to Quiz in Seconds</h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Stop spending hours writing questions. Just provide a topic like "The Renaissance" or upload your lecture notes, and let our AI do the heavy lifting. You review, edit, and launch. It's that simple.
              </p>
              <ul className="mt-6 space-y-4">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-primary mt-1 shrink-0" />
                  <span><span className="font-semibold">Multiple Formats:</span> Support for single-choice, multi-choice, true/false, and short answer questions.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-primary mt-1 shrink-0" />
                  <span><span className="font-semibold">Difficulty Control:</span> Tailor quiz complexity from easy to hard to match your audience's level.</span>
                </li>
                  <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-primary mt-1 shrink-0" />
                    <span><span className="font-semibold">Source Flexibility:</span> Generate from topics, text prompts, or existing documents like PDFs and images.</span>
                </li>
              </ul>
            </div>
           { /*<div className="rounded-lg overflow-hidden shadow-2xl">
              <Image
                src="https://picsum.photos/seed/quizwise-demo/600/450"
                alt="Quiz creation demo"
                width={600}
                height={450}
                className="w-full h-auto"
                data-ai-hint="app interface screenshot"
              />
            </div>*/}
          </div>
        </section>
      </main>

      <footer className="bg-card">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 flex justify-between items-center">
          <p className="text-muted-foreground">&copy; {new Date().getFullYear()} QuizWise. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <Icons.logo className="h-6 w-6 text-muted-foreground" />
            <span className="font-bold font-headline text-muted-foreground">
              QuizWise
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <Card className="bg-background text-left shadow-lg border-2 border-transparent hover:border-primary transition-all duration-300">
      <CardHeader>
        {icon}
        <CardTitle className="mt-4 font-headline">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
