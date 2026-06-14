import type { Session as SupabaseSession, User } from "@supabase/supabase-js";

/** Re-exported Supabase user/session types so the app imports from one place. */
export type AuthUser = User;
export type Session = SupabaseSession;

/** Minimal, serializable view of the current user returned by the API. */
export interface AuthUserSummary {
  id: string;
  email: string | null;
}

/** Token bundle returned by login / register endpoints. */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
  tokenType: string;
}
