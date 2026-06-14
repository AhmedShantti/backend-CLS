import { authenticate } from "@/lib/auth";
import { jsonOk, resultErrorResponse } from "@/lib/http";
import { logout } from "@/services/auth.service";

// POST /api/auth/logout  (Authorization: Bearer <token>)
export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return resultErrorResponse(auth.error);

  const result = await logout(auth.data.db);
  if (!result.ok) return resultErrorResponse(result.error);

  return jsonOk(result.data);
}
