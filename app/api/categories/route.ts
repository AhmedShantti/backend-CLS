import { authenticate } from "@/lib/auth";
import { createAnonClient } from "@/lib/supabase/server";
import {
  jsonOk,
  readJsonBody,
  resultErrorResponse,
  validationErrorResponse,
} from "@/lib/http";
import { listQuerySchema } from "@/schemas/common.schema";
import { createCategorySchema } from "@/schemas/category.schema";
import { createCategory, listCategories } from "@/services/category.service";

// GET /api/categories?page=&pageSize=&search=&sort=
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const parsed = listQuerySchema.safeParse(
    Object.fromEntries(searchParams.entries()),
  );
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const supabase = createAnonClient();
  const result = await listCategories(supabase, parsed.data);
  if (!result.ok) return resultErrorResponse(result.error);

  return jsonOk(result.data);
}

// POST /api/categories  (Authorization: Bearer <token>)
export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const body = await readJsonBody(request);
  const parsed = createCategorySchema.safeParse(body ?? {});
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const result = await createCategory(auth.data.db, parsed.data);
  if (!result.ok) return resultErrorResponse(result.error);

  return jsonOk(result.data, 201);
}
