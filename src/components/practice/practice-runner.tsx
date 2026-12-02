"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import Link from 'next/link';

export default function PracticeRunner({ quiz, token, onFinish }: { quiz: any[], token: string, onFinish: () => void }) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [results, setResults] = useState<any | null>(null);

  const question = quiz[current];

  const handleSelect = (opt: string) => {
    setAnswers(prev => ({ ...prev, [question.question]: opt }));
  };

  const handleToggle = (opt: string) => {
    const existing = answers[question.question] || [];
    const next = existing.includes(opt) ? existing.filter((o: string) => o !== opt) : [...existing, opt];
    setAnswers(prev => ({ ...prev, [question.question]: next }));
  };

  const next = () => setCurrent(c => Math.min(c + 1, quiz.length - 1));
  const prev = () => setCurrent(c => Math.max(c - 1, 0));

  const submit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/practice/grade', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, answers }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to grade');
      setResults(data);
    } catch (e: any) {
      setSubmitError(e.message || 'Failed to grade quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  if (results) {
    return (
      <div className="max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">Results</h2>
        <div className="space-y-4">
          <div className="text-lg font-medium">Score: {results.score} / {results.total}</div>
          {results.results.map((r: any, idx: number) => (
            <Card key={idx} className="p-4">
              <CardHeader>
                <CardTitle>Question {idx + 1}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="font-semibold mb-2">{r.question}</div>

                {/* Short Answer */}
                {r.type === 'Short Answer' ? (
                  <div className="space-y-2">
                    {r.isCorrect ? (
                      <div className="p-2 rounded-md bg-green-50 border border-green-200 text-green-700">{String(r.userAnswer)}</div>
                    ) : (
                      <>
                        <div className="p-2 rounded-md bg-red-50 border border-red-200 text-destructive">{String(r.userAnswer ?? '')}</div>
                        <div className="p-2 rounded-md bg-green-50 border border-green-200 text-green-700">{Array.isArray(r.correctAnswers) ? String(r.correctAnswers[0]) : String(r.correctAnswers)}</div>
                      </>
                    )}
                  </div>
                ) : (
                  /* MCQ / True-False / Multiple Correct */
                  <div className="space-y-2">
                    {(r.options || []).map((opt: string, oi: number) => {
                      const normalizedOpt = String(opt).trim().toLowerCase();
                      const correctList = Array.isArray(r.correctAnswers) ? r.correctAnswers.map((c: any) => String(c).trim().toLowerCase()) : [String(r.correctAnswers || '').trim().toLowerCase()];
                      const userSelected = Array.isArray(r.userAnswer)
                        ? r.userAnswer.map((u: any) => String(u).trim().toLowerCase()).includes(normalizedOpt)
                        : String(r.userAnswer ?? '').trim().toLowerCase() === normalizedOpt;
                      const isCorrectOpt = correctList.includes(normalizedOpt);

                      let optionClasses = 'p-2 rounded-md border';
                      if (isCorrectOpt) optionClasses += ' bg-green-50 border-green-200 text-green-700';
                      if (userSelected && !isCorrectOpt) optionClasses += ' bg-red-50 border-red-200 text-destructive';

                      return (
                        <div key={oi} className={optionClasses}>
                          <div className="flex items-center justify-between">
                            <div className="flex-1">{opt}</div>
                            <div className="text-sm text-muted-foreground">
                              {userSelected ? (isCorrectOpt ? 'Your answer (correct)' : 'Your answer (incorrect)') : (isCorrectOpt ? 'Correct answer' : '')}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => { localStorage.removeItem('practice_quiz'); onFinish(); setResults(null); }}>Done</Button>
          <Link href="/dashboard">
            <Button variant="ghost" onClick={() => localStorage.removeItem('practice_quiz')}>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const progress = ((current + 1) / quiz.length) * 100;

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <CardTitle className="font-headline text-2xl">Practice Quiz</CardTitle>
          <div className="text-sm text-muted-foreground">Question {current + 1} of {quiz.length}</div>
        </div>
        <Progress value={progress} />
      </CardHeader>
      <CardContent>
        {submitError && (
          <div className="mb-4 p-3 rounded-md border border-destructive/50 bg-destructive/10 text-destructive text-sm">
            {submitError}
          </div>
        )}
        <div className="p-4 border rounded-lg bg-card">
          <h2 className="text-xl font-semibold mb-4">{question.question}</h2>
          <div className="space-y-4">
            {question.type === 'Short Answer' ? (
              <input
                className="w-full bg-input px-3 py-2 rounded border"
                placeholder="Your answer..."
                value={answers[question.question] || ''}
                onChange={(e) => setAnswers(prev => ({ ...prev, [question.question]: e.target.value }))}
              />
            ) : (question.options || []).map((opt: string, i: number) => (
              <div
                key={i}
                onClick={(e) => {
                  const tag = (e.target as HTMLElement).tagName;
                  if (["INPUT", "BUTTON", "A", "SVG", "PATH"].includes(tag)) return;

                  if (question.type === 'multiple correct') {
                    handleToggle(opt);
                  } else {
                    handleSelect(opt);
                  }
                }}
                className="flex items-center space-x-3 p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors cursor-pointer"
              >
                {question.type === 'multiple correct' ? (
                  <Checkbox
                    id={`${current}-${i}`}
                    checked={(answers[question.question] || []).includes(opt)}
                    onCheckedChange={() => handleToggle(opt)}
                  />
                ) : (
                  <RadioGroup
                    onValueChange={(val) => handleSelect(val)}
                    value={answers[question.question] || ''}
                    className="w-full"
                  >
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value={opt} id={`${current}-${i}`} />
                    </div>
                  </RadioGroup>
                )}
                <div className="flex-1">{opt}</div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={prev} disabled={current === 0}>Previous</Button>
        {current < quiz.length - 1 ? (
          <Button onClick={next}>Next</Button>
        ) : (
          <Button onClick={submit} disabled={submitting}>{submitting ? 'Submitting...' : 'Finish and Show Results'}</Button>
        )}
      </CardFooter>
    </Card>
  );
}