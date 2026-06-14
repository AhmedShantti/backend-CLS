import { NextResponse } from "next/server";
import type { z } from "zod";

import type { ErrorCode, ResultError } from "@/utils/result";

/**
 * HTTP helpers shared by every route handler. They map the service layer's
 * typed errors into consistent JSON responses so handlers stay thin.
 *
 * Response envelope:
 *   success -> { data: T }
 *   error   -> { error: { code, message, fields? } }
 */

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION: 422,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNAUTHORIZED: 401,
  UNKNOWN: 500,
};

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function jsonError(
  code: ErrorCode,
  message: string,
  fields?: Record<string, string>,
): NextResponse {
  return NextResponse.json(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    { status: STATUS_BY_CODE[code] },
  );
}

/** Convert a failed service Result error into a JSON HTTP response. */
export function resultErrorResponse(error: ResultError): NextResponse {
  return jsonError(error.code, error.message, error.fields);
}

/** Convert a ZodError into a 422 response with field-level messages. */
export function validationErrorResponse(error: z.ZodError): NextResponse {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!(key in fields)) fields[key] = issue.message;
  }
  return jsonError("VALIDATION", "Please fix the highlighted fields", fields);
}

/** Safely parse a JSON request body; returns null on empty/invalid bodies. */
export async function readJsonBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
