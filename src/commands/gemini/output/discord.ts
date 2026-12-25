import type { GeminiSource, NormalizedGeminiAnswer } from '../types/types.ts';
import { splitTextSmartly } from '../utils/splitSmart.ts';
import { MAX_SOURCES } from './schema.ts';

export const DISCORD_CHUNK_LIMIT = 1950;
export const DISCORD_MAX_REPLY_PARTS = 5;

const TRUNCATION_NOTE = '\n\n_… (câu trả lời quá dài, đã được rút gọn)_';

export interface DiscordReply {
  status: NormalizedGeminiAnswer['status'];
  parts: string[];
  sources: GeminiSource[];
  truncated: boolean;
}

function escapeUrl(url: string): string {
  return url.replace(/\(/g, '%28').replace(/\)/g, '%29');
}

function formatSources(sources: GeminiSource[]): string {
  const links = sources.slice(0, MAX_SOURCES).map((source, index) => {
    return `[${index + 1}](${escapeUrl(source.url)})`;
  });

  return `\n\n-# Nguồn: ${links.join(', ')}`;
}

function capParts(parts: string[]): { parts: string[]; truncated: boolean } {
  if (parts.length <= DISCORD_MAX_REPLY_PARTS) {
    return {
      parts,
      truncated: false,
    };
  }

  const kept = parts.slice(0, DISCORD_MAX_REPLY_PARTS);
  const lastIndex = kept.length - 1;
  const last = kept[lastIndex] ?? '';
  const budget = DISCORD_CHUNK_LIMIT - TRUNCATION_NOTE.length;
  const trimmedLast = last.length > budget ? last.slice(0, budget).replace(/\n[^\n]*$/, '') : last;

  kept[lastIndex] = trimmedLast + TRUNCATION_NOTE;
  return { parts: kept, truncated: true };
}

// buildDiscordReply splits the answer into Discord chunks and appends linked source numbers.
export function buildDiscordReply(answer: NormalizedGeminiAnswer): DiscordReply {
  const content =
    answer.status === 'ok' && answer.sources.length > 0
      ? `${answer.answer}${formatSources(answer.sources)}`
      : answer.answer;

  const chunks = splitTextSmartly(content, DISCORD_CHUNK_LIMIT);
  const { parts, truncated } = capParts(chunks);

  return {
    status: answer.status,
    parts: parts.length > 0 ? parts : ['...'],
    sources: answer.sources,
    truncated,
  };
}
