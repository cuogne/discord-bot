import { logger } from '../../../logging/logger.ts';
import { fetchWithTimeout } from '../../../utils/http.ts';
import {
  TAVILY_MAX_CHARS_PER_RESULT,
  TAVILY_MAX_RESULTS,
  TAVILY_MIN_SCORE,
  TAVILY_SEARCH_URL,
} from './const.ts';

export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

interface TavilyApiResponse {
  results?: Array<{
    title?: string;
    url?: string;
    content?: string;
    score?: number;
  }>;
}

// isTavilyConfigured reports whether a Tavily API key is present.
export function isTavilyConfigured(): boolean {
  return Boolean(process.env.TAVILY_API_KEY);
}

// searchTavily searches Tavily and returns filtered, length-limited results.
export async function searchTavily(query: string): Promise<TavilySearchResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return [];
  }

  try {
    const response = await fetchWithTimeout(TAVILY_SEARCH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        search_depth: 'basic', // ultra-fast(1), fast(1), basic(1: default), advanced(2)
        max_results: TAVILY_MAX_RESULTS,
        chunks_per_source: 2,
      }),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      logger.warn(
        { status: response.status, detail, query },
        'Tavily search failed, answering without web context',
      );
      return [];
    }

    const data = (await response.json()) as TavilyApiResponse;
    const results: TavilySearchResult[] = [];

    for (const result of data.results ?? []) {
      const url = result.url?.trim();
      const content = result.content?.trim();
      const score = result.score ?? 0;

      if (!url || !content || score < TAVILY_MIN_SCORE) {
        continue;
      }

      results.push({
        title: result.title?.trim() || url,
        url,
        content: content.slice(0, TAVILY_MAX_CHARS_PER_RESULT),
        score,
      });

      if (results.length >= TAVILY_MAX_RESULTS) {
        break;
      }
    }

    return results;
  } catch (err) {
    logger.warn(
      {
        err,
        query,
      },
      'Tavily search error, answering without web context',
    );
    return [];
  }
}
