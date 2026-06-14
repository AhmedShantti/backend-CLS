import { createAnonClient, createUserClient } from "@/lib/supabase/server";
import type { DbClient } from "@/services/types";
import type { AuthUser } from "@/types/auth.types";
import { err, ok, type Result } from "@/utils/result";

/**
 * Bearer-token auth helpers for route handlers. Clients authenticate by sending
 * `Authorization: Bearer <access_token>` (the token returned from /api/auth/login).
 */

/** Extract the raw Bearer token from a request, or null if absent/malformed. */
export function getBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token.trim() || null;
}

/** The authenticated context handed to protected handlers. */
export interface AuthContext {
  user: AuthUser;
  token: string;
  /** Supabase client scoped to this user's token (RLS runs as the user). */
  db: DbClient;
}

/**
 * Validate the request's Bearer token against Supabase. Returns a Result so
 * handlers branch cleanly; the token is verified server-side (not trusted blindly).
 */
export async function authenticate(
  request: Request,
): Promise<Result<AuthContext>> {
  const token = getBearerToken(request);
  if (!token) {
    return err("UNAUTHORIZED", "Missing or malformed Authorization header");
  }

  // Validate the token by resolving the user it belongs to.
  const anon = createAnonClient();
  const { data, error } = await anon.auth.getUser(token);
  if (error || !data.user) {
    return err("UNAUTHORIZED", "Invalid or expired token");
  }

  return ok({ user: data.user, token, db: createUserClient(token) });
}
