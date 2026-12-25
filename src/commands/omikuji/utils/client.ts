import type { GoogleGenAI } from '@google/genai';
import { generateGeminiText } from '../../../core/gemini/generate.ts';
import { generateWithModelFallback } from '../../../core/gemini/fallback.ts';

export interface OmikujiGenerationResult {
  text: string;
  model: string;
  tokensInput: number;
  tokensOutput: number;
}

export async function generateOmikujiMessage(
  ai: GoogleGenAI,
  prompt: string,
): Promise<OmikujiGenerationResult> {
  const { result, model } = await generateWithModelFallback((modelId, signal) =>
    generateGeminiText(ai, modelId, {
      contents: prompt,
      config: {
        temperature: 0.7,
      },
      abortSignal: signal,
    }),
  );

  return {
    text: result.text,
    model,
    tokensInput: result.tokensInput,
    tokensOutput: result.tokensOutput,
  };
}
