import type { LoginInput, RegisterInput } from "@/schemas/auth.schema";
import type { AuthTokens, AuthUserSummary } from "@/types/auth.types";
import { err, ok, type Result } from "@/utils/result";

import type { DbClient } from "@/services/types";

/**
 * Auth business logic. Wraps Supabase Auth and returns the typed Result shape
 * the rest of the app uses. Token-based: callers receive access/refresh tokens
 * to send back as Bearer credentials on subsequent requests.
 */

function toSummary(user: { id: string; email?: string }): AuthUserSummary {
  return { id: user.id, email: user.email ?? null };
}

function toTokens(session: {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  token_type: string;
}): AuthTokens {
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? null,
    tokenType: session.token_type,
  };
}

export interface AuthResult {
  user: AuthUserSummary;
  tokens: AuthTokens;
}

export interface RegisterResult {
  user: AuthUserSummary;
  tokens: AuthTokens | null;
  /** True when email confirmation is enabled and no session was issued yet. */
  needsEmailConfirmation: boolean;
}

export async function login(
  db: DbClient,
  input: LoginInput,
): Promise<Result<AuthResult>> {
  const { data, error } = await db.auth.signInWithPassword(input);
  if (error || !data.session || !data.user) {
    return err("UNAUTHORIZED", "Invalid email or password");
  }
  return ok({ user: toSummary(data.user), tokens: toTokens(data.session) });
}

export async function register(
  db: DbClient,
  input: RegisterInput,
  emailRedirectTo?: string,
): Promise<Result<RegisterResult>> {
  const { data, error } = await db.auth.signUp({
    email: input.email,
    password: input.password,
    options: emailRedirectTo ? { emailRedirectTo } : undefined,
  });

  if (error || !data.user) {
    return err("VALIDATION", error?.message ?? "Could not create account", {
      email: error?.message ?? "Could not create account",
    });
  }

  return ok({
    user: toSummary(data.user),
    tokens: data.session ? toTokens(data.session) : null,
    needsEmailConfirmation: !data.session,
  });
}

export async function logout(db: DbClient): Promise<Result<{ success: true }>> {
  const { error } = await db.auth.signOut();
  if (error) return err("UNKNOWN", error.message);
  return ok({ success: true });
}
