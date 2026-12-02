"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye } from 'lucide-react';

export default function ParticipantAttemptView({ attemptId }: { attemptId: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/attempts/${attemptId}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load');
      setData(json);
    } catch (e: any) {
      setError(e.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { setOpen(val); if (val) load(); if (!val) { setData(null); setError(null); } }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="View attempt">
          <Eye className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="w-full max-w-3xl">
        <DialogHeader>
          <DialogTitle>Participant Performance</DialogTitle>
          <DialogDescription>View question-level answers and correctness (teacher-only).</DialogDescription>
        </DialogHeader>

        <div className="mt-4 max-h-[70vh] overflow-auto">
          {loading && <div>Loading...</div>}
          {error && <div className="text-destructive">{error}</div>}
          {data && (
            (() => {
              // Normalize answers to an array even if API returned a single object
              const answersArray = Array.isArray(data.answers) ? data.answers : data.answers ? [data.answers] : [];
              return (
                <div className="space-y-4">
                  <div className="mb-4">
                    {(() => {
                      const correctCount = answersArray.filter((a: any) => a.isCorrect).length;
                      const pct = answersArray.length ? Math.round((correctCount / answersArray.length) * 100) : 0;
                      return (
                        <>
                          <div className="text-lg font-semibold">Correct: {correctCount} / {answersArray.length}</div>
                          <div className="text-sm text-muted-foreground">{pct}% • Submitted: {data.attempt.submitted_at ? new Date(data.attempt.submitted_at).toLocaleString() : 'N/A'}</div>
                        </>
                      );
                    })()}
                  </div>

                  <div className="space-y-3">
                    {answersArray.map((r: any, idx: number) => (
                      <Card key={idx} className="p-4 w-full">
                        <CardHeader>
                          <CardTitle>Question {idx + 1}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="font-semibold mb-2 break-words">{r.question?.text}</div>
                          {/* Normalize options */}
                          {(() => {
                            const rawOptions = r.question?.options;
                            let optionsArray: any[] = [];
                            try {
                              if (Array.isArray(rawOptions)) optionsArray = rawOptions;
                              else if (rawOptions && typeof rawOptions === 'object') {
                                if (Array.isArray((rawOptions as any).options)) optionsArray = (rawOptions as any).options;
                                else if (Array.isArray(Object.values(rawOptions))) {
                                  // Might be an object that directly contains options as values
                                  optionsArray = Object.values(rawOptions);
                                }
                              } else if (typeof rawOptions === 'string') {
                                const parsed = JSON.parse(rawOptions);
                                if (Array.isArray(parsed)) optionsArray = parsed;
                                else if (parsed && Array.isArray(parsed.options)) optionsArray = parsed.options;
                              }
                            } catch (e) {
                              optionsArray = [];
                            }

                            // Normalize selected options
                            let selectedArray: string[] = [];
                            try {
                              if (Array.isArray(r.selectedOptions)) selectedArray = r.selectedOptions.map((s: any) => String(s).trim().toLowerCase());
                              else if (typeof r.selectedOptions === 'string') {
                                const parsedSel = JSON.parse(r.selectedOptions);
                                if (Array.isArray(parsedSel)) selectedArray = parsedSel.map((s: any) => String(s).trim().toLowerCase());
                                else selectedArray = [String(r.selectedOptions).trim().toLowerCase()];
                              } else if (r.selectedOptions != null) {
                                selectedArray = [String(r.selectedOptions).trim().toLowerCase()];
                              }
                            } catch (e) {
                              selectedArray = [String(r.selectedOptions ?? '').trim().toLowerCase()];
                            }

                            // Determine correct answers list
                            let correctList: string[] = [];
                            const hasIsCorrect = optionsArray.some((o: any) => o && Object.prototype.hasOwnProperty.call(o, 'is_correct'));
                            if (hasIsCorrect) {
                              correctList = optionsArray.filter((o: any) => o.is_correct).map((o: any) => String(o.text).trim().toLowerCase());
                            } else if (r.question && typeof r.question.options === 'object' && Array.isArray((r.question.options as any).correctAnswers)) {
                              correctList = (r.question.options as any).correctAnswers.map((c: any) => String(c).trim().toLowerCase());
                            }

                            if (r.question?.type === 'Short Answer') {
                              return (
                                <div className="space-y-2">
                                  {r.isCorrect ? (
                                    <div className="p-2 rounded-md bg-green-50 border border-green-200 text-green-700 break-words">{String(r.selectedOptions)}</div>
                                  ) : (
                                    <>
                                      <div className="p-2 rounded-md bg-red-50 border border-red-200 text-destructive break-words">{String(r.selectedOptions ?? '')}</div>
                                      <div className="p-2 rounded-md bg-green-50 border border-green-200 text-green-700 break-words">{correctList[0] ?? ''}</div>
                                    </>
                                  )}
                                </div>
                              );
                            }

                            return (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {optionsArray.map((opt: any, oi: number) => {
                                  const optText = typeof opt === 'string' ? opt : opt?.text ?? '';
                                  const normalizedOpt = String(optText).trim().toLowerCase();
                                  const userSelected = selectedArray.includes(normalizedOpt);
                                  const isCorrectOpt = correctList.includes(normalizedOpt);

                                  let optionClasses = 'p-2 rounded-md border';
                                  if (isCorrectOpt) optionClasses += ' bg-green-50 border-green-200 text-green-700';
                                  if (userSelected && !isCorrectOpt) optionClasses += ' bg-red-50 border-red-200 text-destructive';

                                  return (
                                    <div key={oi} className={optionClasses}>
                                      <div className="flex items-center justify-between">
                                        <div className="flex-1 break-words">{optText}</div>
                                        <div className="text-sm text-muted-foreground">
                                          {userSelected ? (isCorrectOpt ? 'Selected (correct)' : 'Selected (incorrect)') : (isCorrectOpt ? 'Correct' : '')}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}