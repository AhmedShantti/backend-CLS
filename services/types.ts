import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

/**
 * The typed Supabase client every service depends on. Services are pure
 * functions of (client, input) -> Result, which keeps them trivially testable
 * and decoupled from how the client was created (anon vs. user-scoped).
 */
export type DbClient = SupabaseClient<Database>;
