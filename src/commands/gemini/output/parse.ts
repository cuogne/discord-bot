import type { GeminiAnswerStatus, GeminiSource, NormalizedGeminiAnswer } from '../types/types.ts';
import { ANSWER_STATUSES, MAX_ANSWER_CHARS, MAX_SOURCES } from './schema.ts';

export class GeminiOutputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeminiOutputError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeSources(rawSources: unknown, allowedSources: GeminiSource[]): GeminiSource[] {
  if (!Array.isArray(rawSources)) {
    return [];
  }

  const allowedByUrl = new Map(allowedSources.map((source) => [source.url, source]));
  const seenUrls = new Set<string>();
  const sources: GeminiSource[] = [];

  for (const raw of rawSources) {
    if (!isRecord(raw) || typeof raw.url !== 'string') {
      continue;
    }

    const url = raw.url.trim();
    const allowed = allowedByUrl.get(url);
    if (!allowed || seenUrls.has(url) || !isHttpUrl(url)) {
      continue;
    }

    const title =
      typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : allowed.title;
    seenUrls.add(url);
    sources.push({ title, url });

    if (sources.length >= MAX_SOURCES) {
      break;
    }
  }

  return sources;
}

// parseGeminiAnswer parses and validates the JSON answer, keeping only allowed sources.
export function parseGeminiAnswer(
  rawText: string,
  allowedSources: GeminiSource[] = [],
): NormalizedGeminiAnswer {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText.trim());
  } catch {
    throw new GeminiOutputError('Gemini returned invalid JSON');
  }

  if (!isRecord(parsed)) {
    throw new GeminiOutputError('Gemini returned a non-object JSON value');
  }

  const status = parsed.status;
  if (typeof status !== 'string' || !ANSWER_STATUSES.includes(status as GeminiAnswerStatus)) {
    throw new GeminiOutputError(`Gemini returned an unknown status: ${String(status)}`);
  }

  if (typeof parsed.answer !== 'string') {
    throw new GeminiOutputError('Gemini returned no answer field');
  }

  const answer = parsed.answer.trim();
  if (!answer) {
    throw new GeminiOutputError('Gemini returned an empty answer');
  }

  if (answer.length > MAX_ANSWER_CHARS) {
    throw new GeminiOutputError(
      `Gemini returned an answer longer than ${MAX_ANSWER_CHARS} characters`,
    );
  }

  return {
    status: status as GeminiAnswerStatus,
    answer,
    sources: status === 'ok' ? normalizeSources(parsed.sources, allowedSources) : [],
  };
}
