import type { GoogleGenAI, Part } from '@google/genai';
import { generateWithModelsFallback, getPreferredModels } from '../../../core/gemini/fallback.ts';
import { formatVietnamDateTime } from '../../../utils/date.ts';
import { generateGeminiContent } from '../model/gemini.ts';
import { parseGeminiAnswer } from '../output/parse.ts';
import { ANSWER_RESPONSE_JSON_SCHEMA } from '../output/schema.ts';
import { buildSystemInstruction } from '../prompt/index.ts';
import { buildUserContents } from '../prompt/user.ts';
import { buildWebContext, isWebSearchEnabled, shouldUseWebSearch } from '../search/webContext.ts';
import type { GeminiAnswerResult, GeminiAttachment, PreparedSearch } from '../types/types.ts';

// resolveGeminiModels returns the ordered model list with the preferred model first.
export function resolveGeminiModels(selectedModel?: string): string[] {
  return getPreferredModels(selectedModel);
}

// prepareWebContext prepares the web context for Gemini generation based on the prompt and whether web search is forced.
export async function prepareWebContext(
  prompt: string,
  forceWebSearch: boolean,
): Promise<PreparedSearch> {
  const searchEnabled = isWebSearchEnabled() && (forceWebSearch || shouldUseWebSearch(prompt));
  // If web search is not enabled or not needed, return a null web context (from user options)
  if (!searchEnabled) {
    return {
      searchEnabled: false,
      webContext: null,
    };
  }

  const searchStartedAt = formatVietnamDateTime(new Date()); // Timestamp for the search context

  // buildWebContext fetches the web context based on the prompt and search timestamp
  const webContext = await buildWebContext(prompt, searchStartedAt);
  return {
    searchEnabled: true,
    webContext,
  };
}

// generateAnswer sends one prompt to Gemini with model fallback and returns the validated answer.
export async function generateAnswer(
  ai: GoogleGenAI,
  prompt: string,
  attachment: GeminiAttachment | undefined,
  models: readonly string[],
  search: PreparedSearch,
): Promise<GeminiAnswerResult> {
  const currentDateTime = formatVietnamDateTime(new Date()); // Timestamp for the system instruction

  // build the system instruction based on the presence of attachment, web search, and web context
  const systemInstruction = buildSystemInstruction({
    hasAttachment: Boolean(attachment),
    searchEnabled: search.searchEnabled,
    hasWebContext: Boolean(search.webContext),
    currentDateTime,
  });

  // buildUserContents constructs the user contents for Gemini generation, including the prompt, attachment, and web context
  const userParts: Part[] = buildUserContents(prompt, attachment, search.webContext?.contextBlock);

  // try the resolved models in order, one request per model
  const { result, model } = await generateWithModelsFallback(async (modelId, signal) => {
    const response = await generateGeminiContent(ai, modelId, {
      systemInstruction,
      contents: [
        {
          role: 'user',
          parts: userParts,
        },
      ],
      responseSchema: ANSWER_RESPONSE_JSON_SCHEMA,
      abortSignal: signal,
    });
    const answer = parseGeminiAnswer(response.text.trim(), search.webContext?.sources ?? []);

    return {
      answer,
      tokensInput: response.tokensInput,
      tokensOutput: response.tokensOutput,
    };
  }, models);

  return {
    ...result.answer,
    model,
    tokensInput: result.tokensInput,
    tokensOutput: result.tokensOutput,
  };
}
