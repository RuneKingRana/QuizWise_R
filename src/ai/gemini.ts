import { GoogleGenAI, Type, type GenerateContentParameters, type GenerateContentResponse } from '@google/genai';
import fs from 'fs';
import path from 'path';

export const GEMINI_MODEL = 'gemini-3.8-flash';

function resolveGeminiApiKey(): string {
  // If user configured GEMINI_API_KEY in .env, read it so container defaults don't shadow it
  try {
    const envPath = path.join(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const idx = trimmed.indexOf('=');
        if (idx !== -1 && trimmed.slice(0, idx).trim() === 'GEMINI_API_KEY') {
          const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
          if (val) return val;
        }
      }
    }
  } catch {
    // ignore
  }

  return process.env.GEMINI_API_KEY?.trim() || '';
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets or .env.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(err: any): number | undefined {
  return err?.status ?? err?.statusCode ?? err?.error?.code;
}

function formatGeminiError(err: any): Error {
  const status = getErrorStatus(err);
  const msg = String(err?.message || 'Gemini API request failed.');
  console.error('[Gemini API error]', { status, message: msg });
  if (status === 400 || status === 403 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return new Error(
      `Gemini API rejected the request (${status ?? 'auth error'}). Please verify GEMINI_API_KEY in Settings > Secrets or .env.`
    );
  }
  if (status === 404 || msg.includes('NOT_FOUND')) {
    return new Error(`The configured Gemini model (${GEMINI_MODEL}) was not found or is unavailable for this API key.`);
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return new Error('Gemini API rate limit or quota exceeded. Please wait a moment and try again.');
  }
  if (status === 503 || status === 500 || status === 504 || msg.includes('UNAVAILABLE')) {
    return new Error('Gemini AI is currently experiencing high demand. Please try again in a few seconds.');
  }
  return new Error(msg);
}

export async function generateContentWithRetry(
  params: Omit<GenerateContentParameters, 'model'> & { model?: string },
  maxRetries = 2
): Promise<GenerateContentResponse> {
  const ai = getGeminiClient();
  const model = params.model || GEMINI_MODEL;
  let lastErr: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ai.models.generateContent({
        ...params,
        model,
      });
    } catch (err: any) {
      lastErr = err;
      const status = getErrorStatus(err);
      const isTransient = status === 429 || status === 500 || status === 503 || status === 504;
      if (!isTransient || attempt === maxRetries) {
        throw formatGeminiError(err);
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw formatGeminiError(lastErr);
}

export const quizQuestionsResponseSchema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      description: 'An array of generated quiz questions with options and correct answers.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: {
            type: Type.STRING,
            description: 'The text of the quiz question.',
          },
          options: {
            type: Type.ARRAY,
            description: 'Answer choices (4 options for MCQ single, ["True", "False"] for True/False, empty array for Short Answer).',
            items: { type: Type.STRING },
          },
          correctAnswers: {
            type: Type.ARRAY,
            description: 'Array containing the correct answer string(s). Must not be empty.',
            items: { type: Type.STRING },
          },
          type: {
            type: Type.STRING,
            description: 'Question format: "MCQ single", "True/False", or "Short Answer".',
          },
        },
        required: ['question', 'correctAnswers', 'type'],
      },
    },
  },
  required: ['questions'],
};
