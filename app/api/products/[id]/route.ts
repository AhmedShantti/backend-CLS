import { authenticate } from "@/lib/auth";
import { createAnonClient } from "@/lib/supabase/server";
import {
  jsonOk,
  readJsonBody,
  resultErrorResponse,
  validationErrorResponse,
} from "@/lib/http";
import { updateProductSchema } from "@/schemas/product.schema";
import {
  deleteProduct,
  getProductById,
  updateProduct,
} from "@/services/product.service";

type Params = { params: Promise<{ id: string }> };

// GET /api/products/:id
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = createAnonClient();
  const result = await getProductById(supabase, id);
  if (!result.ok) return resultErrorResponse(result.error);
  return jsonOk(result.data);
}

// PATCH /api/products/:id  (Authorization: Bearer <token>)
export async function PATCH(request: Request, { params }: Params) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const { id } = await params;
  const body = await readJsonBody(request);
  const parsed = updateProductSchema.safeParse(body ?? {});
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const result = await updateProduct(auth.data.db, id, parsed.data);
  if (!result.ok) return resultErrorResponse(result.error);
  return jsonOk(result.data);
}

// DELETE /api/products/:id  (Authorization: Bearer <token>)
export async function DELETE(request: Request, { params }: Params) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const { id } = await params;
  const result = await deleteProduct(auth.data.db, id);
  if (!result.ok) return resultErrorResponse(result.error);
  return jsonOk(result.data);
}
