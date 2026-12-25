import type { Content, GenerateContentConfig, GoogleGenAI } from '@google/genai';

export interface GeminiTextRequest {
  contents: string | Content[];
  config?: Omit<GenerateContentConfig, 'abortSignal'>;
  abortSignal?: AbortSignal;
}

export interface GeminiTextResult {
  text: string;
  tokensInput: number;
  tokensOutput: number;
}

// extractGeminiText reads visible text parts without triggering the SDK warning for non-text parts.
export function extractGeminiText(content: Content | undefined): string {
  let text = '';

  for (const part of content?.parts ?? []) {
    if (typeof part.text === 'string' && part.thought !== true) {
      text += part.text;
    }
  }

  return text;
}

// generateGeminiText sends one Gemini request and returns its visible text and token usage.
export async function generateGeminiText(
  ai: GoogleGenAI,
  modelId: string,
  request: GeminiTextRequest,
): Promise<GeminiTextResult> {
  const response = await ai.models.generateContent({
    model: modelId,
    contents: request.contents,
    config: {
      ...request.config,
      abortSignal: request.abortSignal,
    },
  });

  return {
    text: extractGeminiText(response.candidates?.[0]?.content),
    tokensInput: response.usageMetadata?.promptTokenCount ?? 0,
    tokensOutput: response.usageMetadata?.candidatesTokenCount ?? 0,
  };
}
