import { NextResponse } from "next/server";

// GET /  -> service metadata + endpoint index (health check).
export function GET() {
  return NextResponse.json({
    name: "commerce-api",
    status: "ok",
    endpoints: {
      auth: {
        register: "POST /api/auth/register",
        login: "POST /api/auth/login",
        logout: "POST /api/auth/logout",
        me: "GET /api/auth/me",
      },
      products: {
        list: "GET /api/products",
        create: "POST /api/products",
        get: "GET /api/products/:id",
        update: "PATCH /api/products/:id",
        delete: "DELETE /api/products/:id",
      },
      categories: {
        list: "GET /api/categories",
        create: "POST /api/categories",
        get: "GET /api/categories/:id",
        update: "PATCH /api/categories/:id",
        delete: "DELETE /api/categories/:id",
      },
    },
  });
}
