import { authenticate } from "@/lib/auth";
import { createAnonClient } from "@/lib/supabase/server";
import {
  jsonOk,
  readJsonBody,
  resultErrorResponse,
  validationErrorResponse,
} from "@/lib/http";
import { updateCategorySchema } from "@/schemas/category.schema";
import {
  deleteCategory,
  getCategoryById,
  updateCategory,
} from "@/services/category.service";

type Params = { params: Promise<{ id: string }> };

// GET /api/categories/:id
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = createAnonClient();
  const result = await getCategoryById(supabase, id);
  if (!result.ok) return resultErrorResponse(result.error);
  return jsonOk(result.data);
}

// PATCH /api/categories/:id  (Authorization: Bearer <token>)
export async function PATCH(request: Request, { params }: Params) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const { id } = await params;
  const body = await readJsonBody(request);
  const parsed = updateCategorySchema.safeParse(body ?? {});
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const result = await updateCategory(auth.data.db, id, parsed.data);
  if (!result.ok) return resultErrorResponse(result.error);
  return jsonOk(result.data);
}

// DELETE /api/categories/:id  (Authorization: Bearer <token>)
export async function DELETE(request: Request, { params }: Params) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const { id } = await params;
  const result = await deleteCategory(auth.data.db, id);
  if (!result.ok) return resultErrorResponse(result.error);
  return jsonOk(result.data);
}
