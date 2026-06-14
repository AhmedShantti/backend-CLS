import { createAnonClient } from "@/lib/supabase/server";
import {
  jsonOk,
  readJsonBody,
  resultErrorResponse,
  validationErrorResponse,
} from "@/lib/http";
import { registerSchema } from "@/schemas/auth.schema";
import { register } from "@/services/auth.service";

// POST /api/auth/register  { email, password }
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const parsed = registerSchema.safeParse(body ?? {});
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const supabase = createAnonClient();
  const result = await register(
    supabase,
    parsed.data,
    process.env.EMAIL_CONFIRM_REDIRECT_URL,
  );
  if (!result.ok) return resultErrorResponse(result.error);

  return jsonOk(result.data, 201);
}
