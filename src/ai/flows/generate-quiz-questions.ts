// src/ai/flows/generate-quiz-questions.ts
'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating quiz questions based on a topic or prompt.
 *
 * It exports:
 * - `generateQuizQuestions`: An async function that takes a topic or prompt as input and returns a set of quiz questions with possible answers.
 * - `GenerateQuizQuestionsInput`: The input type for the `generateQuizQuestions` function.
 * - `GenerateQuizQuestionsOutput`: The output type for the `generateQuizQuestions` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define the input schema
const GenerateQuizQuestionsInputSchema = z.object({
  topicOrPrompt: z.string().describe('The topic or prompt to generate quiz questions from.'),
  numQuestions: z.number().min(1).max(50).default(5).describe('The number of questions to generate (default: 5).'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium').describe('The difficulty level of the questions (default: medium).'),
  questionType: z.enum(['MCQ single', 'True/False', 'Short Answer', 'All']).default('MCQ single').describe('The type of questions to generate. "All" will generate a mix of types (default: MCQ single).'),
  excludeQuestions: z.array(z.string()).optional().describe('An optional list of previously generated question texts to avoid when regenerating.'),
});
export type GenerateQuizQuestionsInput = z.infer<typeof GenerateQuizQuestionsInputSchema>;

// Define the output schema
const GenerateQuizQuestionsOutputSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      // For single choice, options should contain 3 incorrect and 1 correct answer.
      options: z.array(z.string()).optional(),
      // For single choice, correctAnswers will have one item.
      correctAnswers: z.array(z.string()),
      type: z.string(), // e.g., 'MCQ single', 'True/False'
    })
  ).describe('An array of generated quiz questions with options and correct answers.'),
});
export type GenerateQuizQuestionsOutput = z.infer<typeof GenerateQuizQuestionsOutputSchema>;

// Define the prompt
const generateQuizQuestionsPrompt = ai.definePrompt({
  name: 'generateQuizQuestionsPrompt',
  input: {schema: GenerateQuizQuestionsInputSchema},
  output: {schema: GenerateQuizQuestionsOutputSchema},
  prompt: `You are a quiz generator AI. Generate a set of quiz questions based on the following specifications.

Topic/Prompt: {{{topicOrPrompt}}}
Number of Questions: {{{numQuestions}}}
Difficulty: {{{difficulty}}}
Question Type: {{{questionType}}}

Exclude Questions (if provided): {{{excludeQuestions}}}

**CRITICAL INSTRUCTIONS:**
**When excludeQuestions is provided**: Do NOT reuse or repeat any question text or answers listed in the excludeQuestions array. Produce entirely new and distinct questions and answers compared to that list.
1.  **For "MCQ single" (Multiple Choice Single Answer) questions**:
    *   You MUST provide exactly ONE correct answer.
    *   You MUST provide exactly THREE incorrect but plausible options.
    *   The 'options' array should contain ALL FOUR choices (the one correct answer and the three incorrect ones).
    *   The 'correctAnswers' array MUST contain only the single correct answer string.

2.  **For "True/False" questions**:
    *   The 'options' array should be ["True", "False"].
    *   The 'correctAnswers' array must contain either "True" or "False".

3.  **For "Short Answer" questions**:
    *   The 'options' array should be empty.
    *   The question MUST be designed to be answered with a SINGLE WORD.
    *   The 'correctAnswers' array should contain the ideal single-word answer.

4.  **If Question Type is "All"**: Generate a mix of the above types, respecting the rules for each type.

5.  **MANDATORY for all question types**: The 'correctAnswers' array must NOT be empty. Every question must have at least one correct answer.

Format the output as a JSON object that strictly adheres to the output schema.
`,
});

// Define the flow
const generateQuizQuestionsFlow = ai.defineFlow(
  {
    name: 'generateQuizQuestionsFlow',
    inputSchema: GenerateQuizQuestionsInputSchema,
    outputSchema: GenerateQuizQuestionsOutputSchema,
  },
  async input => {
    const {output} = await generateQuizQuestionsPrompt(input);
    return output!;
  }
);

/**
 * Generates quiz questions based on a topic or prompt.
 * @param input The input for generating quiz questions.
 * @returns A promise that resolves to the generated quiz questions.
 */
export async function generateQuizQuestions(input: GenerateQuizQuestionsInput): Promise<GenerateQuizQuestionsOutput> {
  return generateQuizQuestionsFlow(input);
}
