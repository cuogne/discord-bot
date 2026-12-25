import type { Content } from '@google/genai';

export type GeminiAttachmentKind = 'image' | 'pdf' | 'text';

export interface GeminiAttachment {
  kind: GeminiAttachmentKind;
  name: string;
  url: string;
  mimeType: string;
  data: string;
}

export interface GeminiSource {
  title: string;
  url: string;
}

export type GeminiAnswerStatus = 'ok' | 'clarify' | 'refuse';

export interface NormalizedGeminiAnswer {
  status: GeminiAnswerStatus;
  answer: string;
  sources: GeminiSource[];
}

export interface GeminiAnswerResult extends NormalizedGeminiAnswer {
  model: string;
  tokensInput: number;
  tokensOutput: number;
}

export interface WebContext {
  contextBlock: string;
  sources: GeminiSource[];
}

export interface PreparedSearch {
  searchEnabled: boolean;
  webContext: WebContext | null;
}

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
