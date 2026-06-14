import { authenticate } from "@/lib/auth";
import { createAnonClient } from "@/lib/supabase/server";
import {
  jsonOk,
  readJsonBody,
  resultErrorResponse,
  validationErrorResponse,
} from "@/lib/http";
import { listQuerySchema } from "@/schemas/common.schema";
import { createProductSchema } from "@/schemas/product.schema";
import {
  createProduct,
  listProducts,
  type ProductListFilters,
} from "@/services/product.service";

// GET /api/products?page=&pageSize=&search=&sort=&categoryId=&isActive=
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const parsed = listQuerySchema.safeParse(
    Object.fromEntries(searchParams.entries()),
  );
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const filters: ProductListFilters = {};
  const categoryId = searchParams.get("categoryId");
  if (categoryId) filters.categoryId = categoryId;
  const isActive = searchParams.get("isActive");
  if (isActive !== null) filters.isActive = isActive === "true";

  const supabase = createAnonClient();
  const result = await listProducts(supabase, parsed.data, filters);
  if (!result.ok) return resultErrorResponse(result.error);

  return jsonOk(result.data);
}

// POST /api/products  (Authorization: Bearer <token>)
export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const body = await readJsonBody(request);
  const parsed = createProductSchema.safeParse(body ?? {});
  if (!parsed.success) return validationErrorResponse(parsed.error);

  const result = await createProduct(auth.data.db, parsed.data);
  if (!result.ok) return resultErrorResponse(result.error);

  return jsonOk(result.data, 201);
}
