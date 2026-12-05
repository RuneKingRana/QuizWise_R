import { GoogleGenAI, Type, type GenerateContentParameters, type GenerateContentResponse } from '@google/genai';
import fs from 'fs';
import path from 'path';

export const GEMINI_MODEL = 'gemini-3.8-flash';
const GEMINI_FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-4-hydrogen'];
const DEFAULT_OPENROUTER_MODEL = 'google/gemini-2.5-flash';

function readEnvValue(keyName: string): string {
  // Check .env first so user-configured keys in .env aren't shadowed by container defaults
  try {
    const envPath = path.join(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const idx = trimmed.indexOf('=');
        if (idx !== -1 && trimmed.slice(0, idx).trim() === keyName) {
          const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
          if (val) return val;
        }
      }
    }
  } catch {
    // ignore
  }

  return process.env[keyName]?.trim() || '';
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = readEnvValue('GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error(
      'No AI API key configured. Add OPENROUTER_API_KEY or GEMINI_API_KEY in .env or Settings > Secrets.'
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
  const msg = String(err?.message || 'AI request failed.');
  console.error('[AI API error]', { status, message: msg });
  if (status === 400 || status === 403 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return new Error(
      `API key rejected (${status ?? 'auth error'}). Please verify OPENROUTER_API_KEY or GEMINI_API_KEY in .env / Settings > Secrets.`
    );
  }
  if (status === 404 || msg.includes('NOT_FOUND')) {
    return new Error(`The configured AI model was not found or is unavailable for this API key.`);
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return new Error('AI API rate limit or quota exceeded. Please wait a moment and try again.');
  }
  if (status === 503 || status === 500 || status === 504 || msg.includes('UNAVAILABLE')) {
    return new Error('AI service is currently experiencing high demand. Please try again in a few seconds.');
  }
  return new Error(msg);
}

export async function generateContentWithRetry(
  params: Omit<GenerateContentParameters, 'model'> & { model?: string },
  maxRetries = 1
): Promise<GenerateContentResponse> {
  const ai = getGeminiClient();
  const modelsToTry = params.model
    ? [params.model]
    : GEMINI_FALLBACK_MODELS;

  let lastErr: any;

  for (const model of modelsToTry) {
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
        if (!isTransient) {
          throw formatGeminiError(err);
        }
        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 400 * Math.pow(2, attempt)));
        }
      }
    }
    // Move to next fallback model if current model returned 503/429
  }

  throw formatGeminiError(lastErr);
}

export interface QuizFilePart {
  mimeType: string;
  base64: string;
}

async function generateViaOpenRouter(params: {
  apiKey: string;
  systemInstruction: string;
  prompt: string;
  filePart?: QuizFilePart;
}): Promise<any> {
  const model = readEnvValue('OPENROUTER_MODEL') || DEFAULT_OPENROUTER_MODEL;
  const { apiKey, systemInstruction, prompt, filePart } = params;

  const userContent: any = filePart
    ? filePart.mimeType.startsWith('image/')
      ? [
          { type: 'text', text: prompt },
          {
            type: 'image_url',
            image_url: { url: `data:${filePart.mimeType};base64,${filePart.base64}` },
          },
        ]
      : [
          { type: 'text', text: prompt },
          {
            type: 'file',
            file: {
              filename: filePart.mimeType === 'application/pdf' ? 'document.pdf' : 'document',
              file_data: `data:${filePart.mimeType};base64,${filePart.base64}`,
            },
          },
        ]
    : prompt;

  const jsonContract =
    '\n\nReturn ONLY a raw JSON object with this exact shape: {"questions":[{"question":"string","options":["string"],"correctAnswers":["string"],"type":"MCQ single | True/False | Short Answer"}]}. Do not include markdown fences.';

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-Title': 'QuizWise',
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemInstruction + jsonContract },
        { role: 'user', content: userContent },
      ],
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const errMsg = data?.error?.message || `OpenRouter request failed with status ${response.status}`;
    throw new Error(errMsg);
  }

  const rawText = String(data?.choices?.[0]?.message?.content ?? '').trim();
  if (!rawText) {
    throw new Error('OpenRouter returned an empty response. Please try again.');
  }

  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(cleaned);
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

export async function generateStructuredQuizJson(params: {
  systemInstruction: string;
  prompt: string;
  filePart?: QuizFilePart;
}): Promise<any> {
  const openRouterKey = readEnvValue('OPENROUTER_API_KEY');
  if (openRouterKey) {
    return generateViaOpenRouter({
      apiKey: openRouterKey,
      ...params,
    });
  }

  const contents = params.filePart
    ? {
        parts: [
          {
            inlineData: {
              mimeType: params.filePart.mimeType,
              data: params.filePart.base64,
            },
          },
          { text: params.prompt },
        ],
      }
    : params.prompt;

  const response = await generateContentWithRetry({
    contents,
    config: {
      systemInstruction: params.systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: quizQuestionsResponseSchema,
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('AI returned an empty response. Please try again.');
  }

  return JSON.parse(text);
}
