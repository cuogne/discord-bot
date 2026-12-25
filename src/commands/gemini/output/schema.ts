import type { GeminiSource } from '../types/types.ts';

export const ANSWER_STATUSES = ['ok', 'clarify', 'refuse'] as const;

export type GeminiAnswerStatus = (typeof ANSWER_STATUSES)[number];

export interface NormalizedGeminiAnswer {
  status: GeminiAnswerStatus;
  answer: string;
  sources: GeminiSource[];
}

export const MAX_SOURCES = 5;
export const MAX_ANSWER_CHARS = 9000;

export const ANSWER_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    status: {
      type: 'string',
      enum: [...ANSWER_STATUSES],
      description:
        '"ok" for a normal answer, "clarify" when the request is too ambiguous and one short question is needed, "refuse" when the request cannot or must not be fulfilled.',
    },
    answer: {
      type: 'string',
      maxLength: MAX_ANSWER_CHARS,
      description:
        'Complete final message shown directly to the user on Discord, in natural Discord-flavored Markdown. Write it exactly as it should appear: direct and concise for simple questions, detailed and structured only as needed for complex ones. Do not force a fixed template or headings. No JSON, source list, hidden chain-of-thought, or meta commentary. Hard cap 9000 characters.',
    },
    sources: {
      type: 'array',
      description:
        'Up to 5 sources from the provided <web_search_results> that directly support the answer. Empty for clarify/refuse or when no web results were provided. Never invent URLs.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short page title.' },
          url: {
            type: 'string',
            description: 'Exact http(s) URL from <web_search_results>.',
          },
        },
        required: ['title', 'url'],
        additionalProperties: false,
      },
    },
  },
  required: ['status', 'answer', 'sources'],
  additionalProperties: false,
} as const;
