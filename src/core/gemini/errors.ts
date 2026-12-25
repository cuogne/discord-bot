interface ErrorLike {
  status?: number;
  code?: number;
  statusCode?: number;
  name?: string;
}

// isRetryableError reports whether another model may succeed after this error.
export function isRetryableError(err: unknown): boolean {
  const e = err as ErrorLike | undefined;
  const status =
    typeof e?.status === 'number'
      ? e.status
      : typeof e?.code === 'number'
        ? e.code
        : typeof e?.statusCode === 'number'
          ? e.statusCode
          : undefined;

  // Auth failures affect every model; other API failures may be model-specific.
  if (status !== undefined) {
    return status !== 401 && status !== 403;
  }

  return true;
}

// isTimeoutError reports whether the error came from the Gemini request timeout.
export function isTimeoutError(err: unknown): boolean {
  return (err as ErrorLike | undefined)?.name === 'TimeoutError';
}
