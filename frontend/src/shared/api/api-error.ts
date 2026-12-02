/** Error envelope from NestJS: { error: { code, message, details } }. UI translates `code` via messages errors.* */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(code);
    this.name = 'ApiError';
  }

  static network(): ApiError {
    return new ApiError('NETWORK', 0);
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** Maps an unknown error to a messages key under `errors`. Specific codes fall back to their HTTP family. */
export function errorMessageKey(e: unknown, known: readonly string[]): string {
  if (!isApiError(e)) return 'generic';
  if (known.includes(e.code)) return e.code;
  if (e.status === 404) return 'NOT_FOUND';
  if (e.status === 409) return 'CONFLICT';
  if (e.status === 422 || e.status === 400) return 'VALIDATION_FAILED';
  return 'generic';
}
