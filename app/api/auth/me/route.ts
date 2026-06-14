import { authenticate } from "@/lib/auth";
import { jsonOk, resultErrorResponse } from "@/lib/http";

// GET /api/auth/me  (Authorization: Bearer <token>) -> current user
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const { user } = auth.data;
  return jsonOk({ id: user.id, email: user.email ?? null });
}
