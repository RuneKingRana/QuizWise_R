'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useDropzone } from 'react-dropzone';

type GenerationMethod = 'topic' | 'prompt' | 'file';

const topicSchema = z.object({
  source: z.string().min(3, 'Topic must be at least 3 characters.'),
  numQuestions: z.coerce.number().min(1, "You must generate at least 1 question.").max(20, "You can generate a maximum of 20 questions."),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  questionType: z.enum(['MCQ single', 'True/False', 'Short Answer', 'All']),
});

const promptSchema = z.object({
  source: z.string().min(20, 'Prompt must be at least 20 characters.'),
  numQuestions: z.coerce.number().min(1, "You must generate at least 1 question.").max(20, "You can generate a maximum of 20 questions."),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  questionType: z.enum(['MCQ single', 'True/False', 'Short Answer', 'All']),
});

const fileSchema = z.object({
  fileDataUri: z.string().min(1, 'File is required.'),
  fileType: z.string().min(1, 'File type is required.'),
  numQuestions: z.coerce.number().min(1, "You must generate at least 1 question.").max(50, "You can generate a maximum of 50 questions."),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  questionType: z.enum(['MCQ single', 'True/False', 'Short Answer', 'All']),
});

const getSchema = (method: GenerationMethod) => {
  switch (method) {
    case 'topic':
       return topicSchema.omit({ questionType: true }).extend({ questionType: z.string() });
    case 'prompt':
       return promptSchema.omit({ questionType: true }).extend({ questionType: z.string() });
    case 'file':
      return fileSchema;
    default:
      throw new Error('Invalid generation method');
  }
};

interface Step2Props {
  method: GenerationMethod;
  onBack: () => void;
  onGenerate: (values: any) => void;
  isGenerating: boolean;
  error: string | null;
}

export function Step2_DefineQuiz({ method, onBack, onGenerate, isGenerating, error }: Step2Props) {
  const form = useForm({
    resolver: zodResolver(getSchema(method) as any),
    defaultValues:
      method === 'file'
        ? { fileDataUri: '', fileType: '', numQuestions: 5, difficulty: 'medium', questionType: 'MCQ single' }
        : { source: '', numQuestions: 5, difficulty: 'medium', questionType: 'MCQ single' },
  });

  const { register, handleSubmit, formState: { errors }, setValue, watch } = form;

  const [fileName, setFileName] = useState<string | null>(null);

  const onDrop = (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = async (e) => {
        const dataUri = e.target?.result as string;
        setValue('fileDataUri', dataUri, { shouldValidate: true });
        setValue('fileType', file.type, { shouldValidate: true });
        // Trigger validation immediately to ensure the value is available for submission
        await form.trigger(['fileDataUri', 'fileType']);
      };
      reader.readAsDataURL(file);
    }
  };


  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
        'application/pdf': ['.pdf'],
        'image/png': ['.png'],
        'image/jpeg': ['.jpg', '.jpeg'],
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    },
    maxFiles: 1,
    noClick: true, // disable automatic root click so only the explicit button opens the file dialog
  });

  const fileDataUri = watch('fileDataUri');

  const getTitle = () => {
    switch (method) {
      case 'topic': return 'Define Topic';
      case 'prompt': return 'Define Prompt';
      case 'file': return 'Upload File';
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit(onGenerate)}>
        <CardHeader>
          <CardTitle>Step 2: {getTitle()}</CardTitle>
          <CardDescription>
            Provide the details for the AI to generate your quiz questions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Generation Failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {method === 'file' ? (
            <div>
              <Label>Upload Document</Label>
              <div
                {...getRootProps()}
                className={`mt-2 flex justify-center rounded-lg border-2 border-dashed px-4 sm:px-6 py-6 sm:py-10 w-full max-w-full overflow-hidden ${isDragActive ? 'border-primary' : 'border-input'}`}>
                <input {...getInputProps()} className="sr-only" />
                <div className="text-center w-full overflow-hidden">
                  <div className="mt-4 flex items-center justify-center space-x-3 min-w-0">
                    <Button variant="outline" type="button" onClick={open} className="min-w-0">Upload a file</Button>
                    <p className="pl-2 hidden sm:block text-sm text-muted-foreground">or drag and drop</p>
                    
                  </div>
                  {fileName && <div className="ml-3 text-sm text-muted-foreground  overflow-hidden mt-2">{fileName}</div>}
                  <p className="text-xs leading-5 text-muted-foreground mt-2">PDF, PNG, JPG, XLSX up to 10MB</p>
                  {fileDataUri && <p className="text-sm text-green-600 mt-2">File selected!</p>}
                </div>

              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div>
                  <Label htmlFor="numQuestions">Number of Questions</Label>
                  <Input
                    id="numQuestions"
                    type="number"
                    {...register('numQuestions')}
                    placeholder="e.g., 5"
                    min="1"
                    max="50"
                  />
                  {errors.numQuestions && <p className="text-sm text-destructive mt-1">{errors.numQuestions.message}</p>}
                </div>
                <div>
                  <Label htmlFor="difficulty">Difficulty</Label>
                  <Select
                    defaultValue="medium"
                    onValueChange={(value) => setValue('difficulty', value as 'easy' | 'medium' | 'hard')}
                  >
                    <SelectTrigger id="difficulty">
                      <SelectValue placeholder="Select difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4">
                <Label htmlFor="questionType">Question Type</Label>
                <Select
                  defaultValue="MCQ single"
                  onValueChange={(value) => setValue('questionType', value)}
                >
                  <SelectTrigger id="questionType">
                    <SelectValue placeholder="Select question type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All</SelectItem>
                    <SelectItem value="MCQ single">Multiple Choice (Single Answer)</SelectItem>
                    <SelectItem value="True/False">True / False</SelectItem>
                    <SelectItem value="Short Answer">Short Answer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {errors.fileDataUri && <p className="text-sm text-destructive mt-1">{errors.fileDataUri.message as string}</p>}
            </div>
          ) : (
            <>
              <div>
                <Label htmlFor="source">{method === 'topic' ? 'Topic' : 'Prompt / Text'}</Label>
                {method === 'topic' ? (
                  <Input id="source" {...register('source')} placeholder="e.g., 'The Italian Renaissance'" />
                ) : (
                  <Textarea id="source" {...register('source')} placeholder="Paste your text or write a detailed prompt here..." rows={6} />
                )}
                {errors.source && <p className="text-sm text-destructive mt-1">{errors.source.message}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="numQuestions">Number of Questions</Label>
                  <Input 
                    id="numQuestions"
                    type="number"
                    {...register('numQuestions')}
                    placeholder="e.g., 5"
                    min="1"
                    max="50"
                  />
                  {errors.numQuestions && <p className="text-sm text-destructive mt-1">{errors.numQuestions.message}</p>}
                </div>
                <div>
                  <Label htmlFor="difficulty">Difficulty</Label>
                  <Select
                    defaultValue="medium"
                    onValueChange={(value) => setValue('difficulty', value as 'easy' | 'medium' | 'hard')}
                  >
                    <SelectTrigger id="difficulty">
                      <SelectValue placeholder="Select difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="questionType">Question Type</Label>
                <Select
                  defaultValue="MCQ single"
                  onValueChange={(value) => setValue('questionType', value)}
                >
                  <SelectTrigger id="questionType">
                    <SelectValue placeholder="Select question type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All</SelectItem>
                    <SelectItem value="MCQ single">Multiple Choice (Single Answer)</SelectItem>
                    <SelectItem value="True/False">True / False</SelectItem>
                    <SelectItem value="Short Answer">Short Answer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

            </>
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button type="submit" disabled={isGenerating || (method === 'file' && !fileDataUri)}>
            {isGenerating ? <Loader2 className="mr-2 animate-spin" /> : null}
            Generate Questions
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
