import type { Content, GoogleGenAI } from '@google/genai';

export interface GeminiGenerateRequest {
  systemInstruction: string;
  contents: Content[];
  responseSchema: unknown;
  abortSignal?: AbortSignal;
}

export interface GeminiGenerateResult {
  text: string;
  tokensInput: number;
  tokensOutput: number;
}

// Read text parts directly: GenerateContentResponse.text warns whenever a
// response also contains non-text parts.
export function extractResponseText(content: Content | undefined): string {
  let text = '';

  for (const part of content?.parts ?? []) {
    if (typeof part.text === 'string' && part.thought !== true) {
      text += part.text;
    }
  }

  return text;
}

export async function generateGeminiContent(
  ai: GoogleGenAI,
  modelId: string,
  request: GeminiGenerateRequest,
): Promise<GeminiGenerateResult> {
  const response = await ai.models.generateContent({
    model: modelId,
    contents: request.contents,
    config: {
      systemInstruction: request.systemInstruction,
      responseMimeType: 'application/json',
      responseJsonSchema: request.responseSchema,
      abortSignal: request.abortSignal,
    },
  });

  return {
    text: extractResponseText(response.candidates?.[0]?.content),
    tokensInput: response.usageMetadata?.promptTokenCount ?? 0,
    tokensOutput: response.usageMetadata?.candidatesTokenCount ?? 0,
  };
}
