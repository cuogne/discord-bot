import type { GoogleGenAI, Part } from '@google/genai';
import { GeminiConfigError, getGeminiTimeoutMs } from '../../../core/gemini/config.ts';
import { getPreferredModels } from '../../../core/gemini/fallback.ts';
import { withTimeout } from '../../../core/gemini/timeout.ts';
import { formatVietnamDateTime } from '../../../utils/date.ts';
import { generateGeminiContent } from '../model/gemini.ts';
import { parseGeminiAnswer } from '../output/parse.ts';
import type { NormalizedGeminiAnswer } from '../output/schema.ts';
import { ANSWER_RESPONSE_JSON_SCHEMA } from '../output/schema.ts';
import { buildSystemInstruction } from '../prompt/index.ts';
import { buildUserContents } from '../prompt/user.ts';
import type { WebContext } from '../search/webContext.ts';
import { buildWebContext, isWebSearchEnabled, shouldUseWebSearch } from '../search/webContext.ts';
import type { GeminiAttachment } from '../types/types.ts';

export interface GeminiAnswerResult extends NormalizedGeminiAnswer {
  model: string;
  tokensInput: number;
  tokensOutput: number;
}

export interface PreparedSearch {
  searchEnabled: boolean;
  webContext: WebContext | null;
}

export function resolveGeminiModelId(selectedModel?: string): string {
  const modelId = getPreferredModels(selectedModel)[0];
  if (!modelId) {
    throw new GeminiConfigError();
  }
  return modelId;
}

export function prepareWebContext(
  prompt: string,
  forceWebSearch: boolean,
): Promise<PreparedSearch> {
  const searchEnabled = isWebSearchEnabled() && (forceWebSearch || shouldUseWebSearch(prompt));
  if (!searchEnabled) {
    return Promise.resolve({
      searchEnabled: false,
      webContext: null,
    });
  }

  const searchStartedAt = formatVietnamDateTime(new Date());
  return buildWebContext(prompt, searchStartedAt).then((webContext) => {
    return {
      searchEnabled: true,
      webContext,
    };
  });
}

export async function generateAnswer(
  ai: GoogleGenAI,
  prompt: string,
  attachment: GeminiAttachment | undefined,
  modelId: string,
  search: PreparedSearch,
): Promise<GeminiAnswerResult> {
  const currentDateTime = formatVietnamDateTime(new Date());
  const systemInstruction = buildSystemInstruction({
    hasAttachment: Boolean(attachment),
    searchEnabled: search.searchEnabled,
    hasWebContext: Boolean(search.webContext),
    currentDateTime,
  });
  const userParts: Part[] = buildUserContents(prompt, attachment, search.webContext?.contextBlock);
  const controller = new AbortController();

  const response = await withTimeout(
    generateGeminiContent(ai, modelId, {
      systemInstruction,
      contents: [
        {
          role: 'user',
          parts: userParts,
        },
      ],
      responseSchema: ANSWER_RESPONSE_JSON_SCHEMA,
      abortSignal: controller.signal,
    }),
    getGeminiTimeoutMs(modelId),
    controller,
  );

  const answer = parseGeminiAnswer(response.text.trim(), search.webContext?.sources ?? []);

  return {
    ...answer,
    model: modelId,
    tokensInput: response.tokensInput,
    tokensOutput: response.tokensOutput,
  };
}
