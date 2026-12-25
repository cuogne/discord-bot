interface ErrorLike {
  status?: number;
  code?: number;
  statusCode?: number;
  name?: string;
}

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

  // lỗi API 4xx (trừ 408/429) thì model khác cũng không cứu được; còn lại có thể là lỗi tạm thời
  if (status !== undefined) {
    return status === 408 || status === 429 || status >= 500;
  }

  return true;
}

export function isTimeoutError(err: unknown): boolean {
  return (err as ErrorLike | undefined)?.name === 'TimeoutError';
}
