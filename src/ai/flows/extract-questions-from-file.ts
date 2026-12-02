'use server';

/**
 * @fileOverview Extracts quiz questions and answers from a document (PDF, image, Excel).
 *
 * - extractQuestionsFromFile - A function that handles the extraction of questions from a file.
 * - ExtractQuestionsFromFileInput - The input type for the extractQuestionsFromFile function.
 * - ExtractQuestionsFromFileOutput - The return type for the extractQuestionsFromFile function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractQuestionsFromFileInputSchema = z.object({
  fileDataUri: z
    .string()
    .describe(
      'The file data as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
  fileType: z.string().describe('The type of the uploaded file (e.g., pdf, image, excel).'),
  numQuestions: z.number().describe('Number of questions to extract from the document.'),
  difficulty: z.enum(['easy','medium','hard']).describe('Desired difficulty for the generated questions.'),
  questionType: z.enum(['MCQ single','True/False','Short Answer','All']).describe('Which question type(s) to generate.'),
});
export type ExtractQuestionsFromFileInput = z.infer<
  typeof ExtractQuestionsFromFileInputSchema
>;

const ExtractQuestionsFromFileOutputSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string().describe('The text of the question.'),
      options: z.array(z.string()).optional().describe('The possible answer options (for MCQ/TF).'),
      correctAnswers: z
        .array(z.string())
        .describe('The correct answer(s) to the question.'),
      type: z.string().optional().describe('The detected/assigned question type (e.g., "MCQ single", "Short Answer").'),
    })
  ).describe('An array of extracted questions and answers.'),
});
export type ExtractQuestionsFromFileOutput = z.infer<
  typeof ExtractQuestionsFromFileOutputSchema
>;

export async function extractQuestionsFromFile(
  input: ExtractQuestionsFromFileInput
): Promise<ExtractQuestionsFromFileOutput> {
  return extractQuestionsFromFileFlow(input);
}

const extractQuestionsFromFilePrompt = ai.definePrompt({
  name: 'extractQuestionsFromFilePrompt',
  input: {schema: ExtractQuestionsFromFileInputSchema},
  output: {schema: ExtractQuestionsFromFileOutputSchema},
  prompt: `You are an expert quiz maker and information extractor.

You will be provided the document in data URI format as well as the file type and the desired generation options. Your tasks:

1) Read the document carefully and identify passages that can be converted into quiz questions.
2) Select and return exactly {{numQuestions}} high-quality questions matching the requested difficulty ({{difficulty}}) and question type ({{questionType}}). If questionType is "All", return a balanced mix of question types.
3) For each question, provide:
   - "question": the question text
   - "options": an array of answer option texts when applicable (MCQ: provide 4 options with 1 correct answer; True/False: you may provide ["True","False"]; Short Answer: options may be omitted)
   - "correctAnswers": an array with the correct answer(s)
   - optionally, "type": one of "MCQ single", "True/False", or "Short Answer" to indicate the question format
4) Ensure generated answers are accurate according to the source document and avoid introducing facts not present in the document. If the document lacks enough content for the requested number/difficulty/type, select the best available matches and note those choices in the question's context if necessary.

Return only valid JSON that matches the specified output schema.

Document: {{media url=fileDataUri}}
File Type: {{{fileType}}}`,
});

const extractQuestionsFromFileFlow = ai.defineFlow(
  {
    name: 'extractQuestionsFromFileFlow',
    inputSchema: ExtractQuestionsFromFileInputSchema,
    outputSchema: ExtractQuestionsFromFileOutputSchema,
  },
  async input => {
    const {output} = await extractQuestionsFromFilePrompt(input);
    return output!;
  }
);
