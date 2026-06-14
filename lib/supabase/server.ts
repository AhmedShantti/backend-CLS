import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** Options shared by every server-side client — never persist sessions here. */
const baseOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
} as const;

/**
 * Anonymous client (no user). Used for the auth endpoints (login/register) and
 * for public reads. Subject to the `public` SELECT RLS policies.
 */
export function createAnonClient() {
  return createSupabaseClient<Database>(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    baseOptions,
  );
}

/**
 * Client scoped to an end-user's access token. The token is forwarded to
 * PostgREST via the Authorization header, so all queries run as that user and
 * the `authenticated` RLS write policies apply. Use for any mutating endpoint.
 */
export function createUserClient(accessToken: string) {
  return createSupabaseClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    ...baseOptions,
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}
