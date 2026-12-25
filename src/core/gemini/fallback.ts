import { logger } from '../../logging/logger.ts';
import { GeminiConfigError, getGeminiModels, getGeminiTimeoutMs } from './config.ts';
import { isRetryableError } from './errors.ts';
import { withTimeout } from './timeout.ts';

// getPreferredModels returns the configured model order with the preferred model placed first.
export function getPreferredModels(preferredModel?: string): string[] {
  const models = getGeminiModels();

  if (!preferredModel || !models.includes(preferredModel)) {
    return models;
  }

  return [preferredModel, ...models.filter((model) => model !== preferredModel)];
}

// generateWithModelsFallback tries each resolved model once in order until one succeeds.
export async function generateWithModelsFallback<T>(
  generate: (modelId: string, signal: AbortSignal) => Promise<T>,
  models: readonly string[],
): Promise<{ result: T; model: string }> {
  if (models.length === 0) {
    throw new GeminiConfigError();
  }

  let lastError: unknown;

  for (const [index, model] of models.entries()) {
    const controller = new AbortController();
    try {
      // prettier-ignore
      const result = await withTimeout(
        generate(model, controller.signal),
        getGeminiTimeoutMs(model),
        controller,
      );
      return {
        result,
        model,
      };
    } catch (err) {
      lastError = err;

      if (isRetryableError(err) && index < models.length - 1) {
        const e = err as { status?: number };
        logger.warn(
          {
            model,
            status: e?.status ?? 'unknown',
            err,
          },
          'Gemini API error, trying next model...',
        );
        continue;
      }

      const e = err as { status?: number };
      logger.error(
        {
          model,
          status: e?.status ?? 'unknown',
          err,
        },
        'Gemini API error, no more models to try',
      );

      throw err;
    }
  }

  throw lastError;
}

// generateWithModelFallback resolves configured models and delegates to the shared fallback loop.
export function generateWithModelFallback<T>(
  generate: (modelId: string, signal: AbortSignal) => Promise<T>,
  preferredModel?: string,
): Promise<{ result: T; model: string }> {
  return generateWithModelsFallback(generate, getPreferredModels(preferredModel));
}
