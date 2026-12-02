'use server';

/**
 * @fileOverview Extracts quiz questions and answers from a document (PDF, image, Excel) using @google/genai (gemini-3.8-flash).
 */

import { z } from 'zod';
import zlib from 'zlib';
import { generateContentWithRetry, quizQuestionsResponseSchema } from '@/ai/gemini';

const ExtractQuestionsFromFileInputSchema = z.object({
  fileDataUri: z.string().min(1),
  fileType: z.string(),
  numQuestions: z.number().min(1).max(50),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  questionType: z.enum(['MCQ single', 'True/False', 'Short Answer', 'All']),
});
export type ExtractQuestionsFromFileInput = z.infer<typeof ExtractQuestionsFromFileInputSchema>;

const ExtractQuestionsFromFileOutputSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()).optional(),
      correctAnswers: z.array(z.string()),
      type: z.string().optional(),
    })
  ),
});
export type ExtractQuestionsFromFileOutput = z.infer<typeof ExtractQuestionsFromFileOutputSchema>;

function parseDataUri(dataUri: string, fallbackMime: string): { mimeType: string; base64: string } {
  const marker = ';base64,';
  if (dataUri.startsWith('data:')) {
    const markerIdx = dataUri.indexOf(marker);
    if (markerIdx !== -1) {
      return {
        mimeType: dataUri.slice(5, markerIdx) || fallbackMime || 'application/octet-stream',
        base64: dataUri.slice(markerIdx + marker.length),
      };
    }
  }
  return { mimeType: fallbackMime || 'application/octet-stream', base64: dataUri };
}

function extractTextFromXlsxBase64(base64: string): string {
  const buf = Buffer.from(base64, 'base64');
  const texts: string[] = [];
  let offset = 0;

  while (offset < buf.length - 30) {
    const sig = buf.readUInt32LE(offset);
    if (sig !== 0x04034b50) {
      offset++;
      continue;
    }
    const method = buf.readUInt16LE(offset + 8);
    const compressedSize = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const fileName = buf.toString('utf8', offset + 30, offset + 30 + nameLen);
    const dataStart = offset + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > buf.length) break;

    if (fileName.endsWith('.xml') && (fileName.includes('sharedStrings') || fileName.includes('sheet'))) {
      try {
        const compressed = buf.subarray(dataStart, dataEnd);
        const xmlBuf = method === 8 ? zlib.inflateRawSync(compressed) : compressed;
        const xml = xmlBuf.toString('utf8');
        const matches = xml.match(/<t[^>]*>([^<]+)<\/t>|<v>([^<]+)<\/v>/g) || [];
        const extracted = matches
          .map((tag) => tag.replace(/<[^>]+>/g, '').trim())
          .filter(Boolean);
        if (extracted.length > 0) {
          texts.push(`[${fileName}]\n${extracted.join(' | ')}`);
        }
      } catch {
        // Ignore malformed zip entry
      }
    }
    offset = dataEnd > offset ? dataEnd : offset + 1;
  }

  return texts.join('\n\n').slice(0, 50000);
}

export async function extractQuestionsFromFile(
  input: ExtractQuestionsFromFileInput
): Promise<ExtractQuestionsFromFileOutput> {
  const parsedInput = ExtractQuestionsFromFileInputSchema.parse(input);
  const { fileDataUri, fileType, numQuestions, difficulty, questionType } = parsedInput;

  const { mimeType, base64 } = parseDataUri(fileDataUri, fileType);

  const instructions = `You are an expert quiz maker and information extractor.

Read the provided document carefully and create exactly ${numQuestions} high-quality quiz questions matching the requested difficulty (${difficulty}) and question type (${questionType}).

Rules:
1. For "MCQ single": provide 4 options (1 correct + 3 plausible distractors) in "options", the 1 correct answer in "correctAnswers", and set "type" to "MCQ single".
2. For "True/False": set "options" to ["True", "False"], "correctAnswers" to ["True"] or ["False"], and "type" to "True/False".
3. For "Short Answer": set "options" to [], design the question for a single-word answer, put the single-word answer in "correctAnswers", and set "type" to "Short Answer".
4. If questionType is "All": return a balanced mix of "MCQ single", "True/False", and "Short Answer".
5. Ensure generated answers are grounded strictly in the source document, and "correctAnswers" is never empty.`;

  const isExcel =
    mimeType.includes('spreadsheet') ||
    mimeType.includes('excel') ||
    fileType.toLowerCase().includes('xlsx');

  let contents: any;
  if (isExcel) {
    const spreadsheetText = extractTextFromXlsxBase64(base64);
    if (!spreadsheetText) {
      throw new Error('Could not extract readable text from the uploaded Excel file.');
    }
    contents = `${instructions}\n\nSpreadsheet Content:\n${spreadsheetText}`;
  } else {
    contents = {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64,
          },
        },
        {
          text: `${instructions}\n\nFile Type: ${fileType || mimeType}`,
        },
      ],
    };
  }

  const response = await generateContentWithRetry({
    contents,
    config: {
      systemInstruction:
        'You extract accurate quiz questions from uploaded documents and return valid JSON matching the requested schema.',
      responseMimeType: 'application/json',
      responseSchema: quizQuestionsResponseSchema,
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty response while analyzing the file. Please try again.');
  }

  const parsedJson = JSON.parse(text);
  return ExtractQuestionsFromFileOutputSchema.parse(parsedJson);
}
