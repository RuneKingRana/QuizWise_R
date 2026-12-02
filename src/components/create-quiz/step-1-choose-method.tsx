'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Lightbulb, Upload, Edit } from 'lucide-react';

type GenerationMethod = 'topic' | 'prompt' | 'file' | 'manual';

interface Step1Props {
  onMethodSelect: (method: GenerationMethod) => void;
}

export function Step1_ChooseMethod({ onMethodSelect }: Step1Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Step 1: Choose Your Method</CardTitle>
        <CardDescription>How would you like to create your quiz?</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MethodCard
            icon={<Lightbulb className="h-8 w-8 text-primary" />}
            title="From a Topic"
            description="Give the AI a topic (e.g., 'The American Revolution') and let it create the questions."
            onClick={() => onMethodSelect('topic')}
          />
          <MethodCard
            icon={<FileText className="h-8 w-8 text-primary" />}
            title="From a Prompt"
            description="Provide a detailed prompt or paste text for the AI to base the questions on."
            onClick={() => onMethodSelect('prompt')}
          />
          <MethodCard
            icon={<Upload className="h-8 w-8 text-primary" />}
            title="From a File"
            description="Upload a document (PDF, DOCX, TXT) and have the AI extract questions from it."
            onClick={() => onMethodSelect('file')}
          />
          <MethodCard
            icon={<Edit className="h-8 w-8 text-primary" />}
            title="Create Manually"
            description="Write your own questions and answers from scratch without AI assistance."
            onClick={() => onMethodSelect('manual')}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function MethodCard({
  icon,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <div
      className="p-6 border rounded-lg hover:shadow-lg hover:border-primary transition-all cursor-pointer flex flex-col items-center text-center"
      onClick={onClick}
    >
      {icon}
      <h3 className="text-lg font-bold font-headline mt-4 mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground flex-grow">{description}</p>
      <Button variant="link" className="mt-4">Select</Button>
    </div>
  );
}
