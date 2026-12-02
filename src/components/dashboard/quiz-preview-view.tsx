"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye } from 'lucide-react';

export default function QuizPreviewView({ quizId, triggerLabel }: { quizId: string; triggerLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/quizzes/${quizId}/preview`);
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
        {triggerLabel ? (
          <Button variant="outline" size="sm">
            {triggerLabel}
          </Button>
        ) : (
          <Button variant="ghost" size="icon" title="See Quiz">
            <Eye className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="w-full max-w-3xl">
        <DialogHeader>
          <DialogTitle>Quiz Preview</DialogTitle>
          <DialogDescription>View questions and correct answers (teacher-only).</DialogDescription>
        </DialogHeader>

        <div className="mt-4 max-h-[70vh] overflow-auto">
          {loading && <div>Loading...</div>}
          {error && <div className="text-destructive">{error}</div>}
          {data && (
            <div className="space-y-4">
              <div className="text-lg font-medium">Questions: {(data.questions || []).length}</div>

              {(data.questions || []).map((q: any, idx: number) => (
                <Card key={q.id} className="p-4">
                  <CardHeader>
                    <CardTitle>Question {idx + 1}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="font-semibold mb-2 break-words">{q.question}</div>

                    {/* Short Answer */}
                    {q.type === 'Short Answer' ? (
                      <div className="p-2 rounded-md bg-green-50 border border-green-200 text-green-700 break-words">
                        {(() => {
                          try {
                            if (q.options && q.options.correctAnswers) {
                              return Array.isArray(q.options.correctAnswers) ? String(q.options.correctAnswers[0]) : String(q.options.correctAnswers);
                            }
                            if (Array.isArray(q.options)) {
                              // options array for short answer might not exist
                              return '';
                            }
                            if (typeof q.options === 'string') {
                              const parsed = JSON.parse(q.options);
                              if (parsed && parsed.correctAnswers) return parsed.correctAnswers[0];
                            }
                            return '';
                          } catch (e) {
                            return '';
                          }
                        })()}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(() => {
                          const optionsArray = Array.isArray(q.options) ? q.options : (q.options && q.options.options ? q.options.options : []);
                          const hasIsCorrect = optionsArray.some((o: any) => o && Object.prototype.hasOwnProperty.call(o, 'is_correct'));
                          const correctList = hasIsCorrect ? optionsArray.filter((o: any) => o.is_correct).map((o: any) => String(o.text).trim().toLowerCase()) : (q.options && q.options.correctAnswers ? (q.options.correctAnswers.map((c: any)=>String(c))) : []);

                          return optionsArray.map((opt: any, oi: number) => {
                            const text = typeof opt === 'string' ? opt : opt?.text ?? '';
                            const normalized = String(text).trim().toLowerCase();
                            const isCorrect = correctList.map((c: any) => String(c).trim().toLowerCase()).includes(normalized);
                            const optionClasses = isCorrect ? 'p-2 rounded-md border bg-green-50 border-green-200 text-green-700' : 'p-2 rounded-md border';
                            return (
                              <div key={oi} className={optionClasses}>
                                <div>{text}</div>
                                {isCorrect && <div className="text-sm text-muted-foreground">Correct</div>}
                              </div>
                            );
                          });
                        })()}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}