"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Step2_DefineQuiz } from '@/components/create-quiz/step-2-define-quiz';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PracticeRunner from './practice-runner';
import { Card, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import Link from 'next/link';

export default function PracticeGenerator() {
  const router = useRouter();
  const [quiz, setQuiz] = useState<any | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<'topic' | 'prompt' | 'file'>('topic');

  useEffect(() => {
    // Resume from localStorage if present
    const saved = localStorage.getItem('practice_quiz');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.quiz && parsed.token) {
          setQuiz(parsed.quiz);
          setToken(parsed.token);
        }
      } catch (e) {}
    }
  }, []);

  const handleGenerate = async (values: any) => {
    setIsGenerating(true);
    setError(null);
    try {
      let body: any = {};
      if (values.fileDataUri) {
        body = { method: 'file', fileDataUri: values.fileDataUri, fileType: values.fileType, numQuestions: values.numQuestions, difficulty: values.difficulty, questionType: values.questionType };
      } else {
        body = { method: 'topic', topicOrPrompt: values.source, numQuestions: values.numQuestions, difficulty: values.difficulty, questionType: values.questionType };
      }

      const res = await fetch('/api/practice/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');

      // Shuffle questions and options to prevent predictable ordering
      const shuffleArray = (arr: any[]) => {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      };

      const shuffledQuiz = (data.quiz || []).map((q: any) => ({
        ...q,
        options: q.options ? shuffleArray([...q.options]) : q.options,
      }));

      shuffleArray(shuffledQuiz);

      setQuiz(shuffledQuiz);
      setToken(data.token);
      // Persist display quiz + token (token is encrypted)
      localStorage.setItem('practice_quiz', JSON.stringify({ quiz: shuffledQuiz, token: data.token, expiresAt: data.expiresAt }));
    } catch (e: any) {
      setError(e.message || 'Failed to generate');
    } finally {
      setIsGenerating(false);
    }
  };

  const clearSaved = () => {
    localStorage.removeItem('practice_quiz');
    setQuiz(null);
    setToken(null);
  };

  if (quiz && token) {
    return <PracticeRunner quiz={quiz} token={token} onFinish={clearSaved} />;
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <CardTitle className="text-2xl">Practice: Generate a Quiz for Yourself</CardTitle>
          <Link href="/dashboard">
            <Button variant="ghost" onClick={clearSaved}>Back to Dashboard</Button>
          </Link>
        </div>
      </CardHeader>

      <div className="p-4">
        {/* Method Selector */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Select a Method</label>
          <Select value={selectedMethod} onValueChange={(value: any) => setSelectedMethod(value)}>
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue placeholder="Select method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="topic">From a Topic</SelectItem>
              <SelectItem value="prompt">From a Prompt</SelectItem>
              <SelectItem value="file">From a File</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Step2_DefineQuiz method={selectedMethod} onBack={() => router.push('/dashboard')} onGenerate={handleGenerate} isGenerating={isGenerating} error={error} />
      </div>
    </Card>
  );
}