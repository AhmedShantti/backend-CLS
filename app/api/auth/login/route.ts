import { createAnonClient } from "@/lib/supabase/server";
import {
  jsonOk,
  readJsonBody,
  resultErrorResponse,
  validationErrorResponse,
} from "@/lib/http";
import { loginSchema } from "@/schemas/auth.schema";
import { login } from "@/services/auth.service";

// POST /api/auth/login  { email, password } -> { user, tokens }
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const parsed = loginSchema.safeParse(body ?? {});
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const supabase = createAnonClient();
  const result = await login(supabase, parsed.data);
  if (!result.ok) return resultErrorResponse(result.error);

  return jsonOk(result.data);
}
