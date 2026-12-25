import type { GoogleGenAI } from '@google/genai';
import { generateGeminiText } from '../../../core/gemini/generate.ts';
import type { GeminiGenerateRequest, GeminiGenerateResult } from '../types/types.ts';

// generateGeminiContent adapts the Gemini request to the shared core text-generation helper.
export async function generateGeminiContent(
  ai: GoogleGenAI,
  modelId: string,
  request: GeminiGenerateRequest,
): Promise<GeminiGenerateResult> {
  return generateGeminiText(ai, modelId, {
    contents: request.contents,
    config: {
      systemInstruction: request.systemInstruction,
      responseMimeType: 'application/json',
      responseJsonSchema: request.responseSchema,
    },
    abortSignal: request.abortSignal,
  });
}
