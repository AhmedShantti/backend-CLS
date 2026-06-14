/**
 * A typed Result used by the service layer instead of throwing.
 *
 * Services return `Result<T>` so the calling layer (server actions) can branch
 * on success/failure with full type-safety and never has to catch raw errors
 * crossing the data-access boundary.
 */

export type ErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNAUTHORIZED"
  | "UNKNOWN";

export interface ResultError {
  code: ErrorCode;
  message: string;
  /** Optional field-level messages, keyed by field name. */
  fields?: Record<string, string>;
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: ResultError };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function err<T = never>(
  code: ErrorCode,
  message: string,
  fields?: Record<string, string>,
): Result<T> {
  return { ok: false, error: { code, message, fields } };
}
