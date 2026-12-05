'use server';

/**
 * @fileOverview Generates quiz questions from a topic or prompt using OpenRouter or @google/genai.
 */

import { z } from 'zod';
import { generateStructuredQuizJson } from '@/ai/gemini';

const GenerateQuizQuestionsInputSchema = z.object({
  topicOrPrompt: z.string().min(1, 'Topic or prompt is required.'),
  numQuestions: z.number().min(1).max(50).default(5),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  questionType: z.enum(['MCQ single', 'True/False', 'Short Answer', 'All']).default('MCQ single'),
  excludeQuestions: z.array(z.string()).optional(),
});
export type GenerateQuizQuestionsInput = z.infer<typeof GenerateQuizQuestionsInputSchema>;

const GenerateQuizQuestionsOutputSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()).optional(),
      correctAnswers: z.array(z.string()),
      type: z.string(),
    })
  ),
});
export type GenerateQuizQuestionsOutput = z.infer<typeof GenerateQuizQuestionsOutputSchema>;

export async function generateQuizQuestions(
  input: GenerateQuizQuestionsInput
): Promise<GenerateQuizQuestionsOutput> {
  const parsedInput = GenerateQuizQuestionsInputSchema.parse(input);
  const { topicOrPrompt, numQuestions, difficulty, questionType, excludeQuestions } = parsedInput;

  const excludeSection =
    excludeQuestions && excludeQuestions.length > 0
      ? `\nExclude Questions (do NOT reuse or repeat any of these questions or answers):\n${excludeQuestions
          .map((q, i) => `${i + 1}. ${q}`)
          .join('\n')}\n`
      : '';

  const prompt = `Generate exactly ${numQuestions} quiz questions based on the following specifications.

Topic/Prompt: ${topicOrPrompt}
Number of Questions: ${numQuestions}
Difficulty: ${difficulty}
Question Type: ${questionType}
${excludeSection}
CRITICAL INSTRUCTIONS:
1. For "MCQ single" questions:
   - Provide exactly ONE correct answer.
   - Provide exactly THREE incorrect but plausible distractors.
   - The "options" array must contain ALL FOUR choices (1 correct + 3 incorrect).
   - The "correctAnswers" array must contain only the single correct answer string (matching one item in "options").
   - Set "type" to "MCQ single".
2. For "True/False" questions:
   - Set "options" to ["True", "False"].
   - Set "correctAnswers" to either ["True"] or ["False"].
   - Set "type" to "True/False".
3. For "Short Answer" questions:
   - Set "options" to [].
   - Design the question to be answered with a SINGLE WORD.
   - Set "correctAnswers" to contain the ideal single-word answer.
   - Set "type" to "Short Answer".
4. If Question Type is "All": generate a balanced mix of "MCQ single", "True/False", and "Short Answer" following the rules for each type.
5. MANDATORY for all questions: "correctAnswers" must NOT be empty.`;

  const parsedJson = await generateStructuredQuizJson({
    systemInstruction:
      'You are an expert educational quiz generator. Return accurate, well-structured quiz questions in valid JSON matching the requested schema.',
    prompt,
  });

  return GenerateQuizQuestionsOutputSchema.parse(parsedJson);
}
