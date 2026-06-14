# Commerce API — Backend

A scalable, production-ready **headless REST backend** for an e-commerce platform, built with **Next.js 15 Route Handlers**, **TypeScript**, **Supabase**, and **PostgreSQL**.

This slice ships **Authentication**, **Products CRUD**, and **Categories CRUD** as JSON endpoints. The architecture is layered so future features (Cart, Orders, Checkout, Wishlist, Reviews, Coupons) drop in without refactoring.

## Architecture

One-directional dependency flow:

```
Route Handlers (app/api/**)        ← HTTP boundary: parse, validate (Zod), authenticate
        │  calls
        ▼
Services (services/)               ← business logic, returns Result<T>, never throws
        │  uses
        ▼
Supabase clients (lib/supabase/)   ← data access (anon for reads, user-scoped for writes)
        │
        ▼
PostgreSQL (supabase/migrations)   ← schema, FKs, indexes, triggers, RLS
```

| Layer | Responsibility |
| --- | --- |
| `app/api/**` | HTTP methods, parse JSON/query, Zod validation, Bearer auth, map `Result` → status codes |
| `services/` | Business logic (slug generation, uniqueness, pagination, auth) returning `Result<T>` |
| `schemas/` | Zod validation — single source of input truth |
| `types/` | Domain + DB types (`any`-free) |
| `lib/` | Supabase clients, auth (`authenticate`), HTTP helpers, constants |
| `utils/` | Pure helpers (slug, result) |
| `supabase/migrations/` | SQL: tables, FKs, indexes, `set_updated_at` trigger, RLS |

### Why it scales

- **Services are pure `(client, input) => Result<T>` functions** — adding `order.service.ts` is one file in the same shape; they never throw across the boundary.
- **Auth is Bearer-token based** — stateless, works for any client (web, mobile, server-to-server). `authenticate(request)` validates the token and returns a user-scoped Supabase client so Postgres RLS runs as that user.
- **Consistent JSON envelope and error mapping** — every handler returns `{ data }` or `{ error: { code, message, fields? } }`; service error codes map to HTTP status in one place (`lib/http.ts`).

## Setup

1. `npm install`
2. Create a Supabase project, then `cp .env.local.example .env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor (or `supabase db push`).
4. `npm run dev` (API at http://localhost:3000), `npm run typecheck`, `npm run build`.

## Authentication

Email/password via Supabase Auth. Clients log in, receive `tokens.accessToken`, and send it on protected requests:

```
Authorization: Bearer <accessToken>
```

- Public (no auth): all `GET` list/detail endpoints.
- Protected (Bearer required): all `POST` / `PATCH` / `DELETE` endpoints, plus `/api/auth/me` and `/api/auth/logout`.
- If email confirmation is enabled in Supabase, `register` returns `needsEmailConfirmation: true` and no tokens until the user confirms.

## API reference

Response envelope: success → `{ "data": ... }`, error → `{ "error": { "code", "message", "fields"? } }`.
Error codes → HTTP: `VALIDATION` 422 · `UNAUTHORIZED` 401 · `NOT_FOUND` 404 · `CONFLICT` 409 · `UNKNOWN` 500.

### Auth

| Method | Path | Auth | Body |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | — | `{ email, password }` |
| POST | `/api/auth/login` | — | `{ email, password }` |
| POST | `/api/auth/logout` | Bearer | — |
| GET | `/api/auth/me` | Bearer | — |

### Products

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/products` | — | Query: `page`, `pageSize`, `search`, `sort`, `categoryId`, `isActive` |
| POST | `/api/products` | Bearer | `{ name, price, stock?, description?, category_id?, images?, is_active?, slug? }` |
| GET | `/api/products/:id` | — | |
| PATCH | `/api/products/:id` | Bearer | Partial update |
| DELETE | `/api/products/:id` | Bearer | |

### Categories

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/categories` | — | Query: `page`, `pageSize`, `search`, `sort`. Includes `product_count` |
| POST | `/api/categories` | Bearer | `{ name, description?, image?, slug? }` |
| GET | `/api/categories/:id` | — | |
| PATCH | `/api/categories/:id` | Bearer | Partial update |
| DELETE | `/api/categories/:id` | Bearer | Products become uncategorized (FK `on delete set null`) |

`sort` accepts `newest` (default) · `oldest` · `name_asc` · `name_desc`. Slugs auto-generate from `name` when omitted and are uniqueness-resolved; duplicate names are rejected (`409 CONFLICT`).

## Example

```bash
# Register / login
curl -X POST localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"supersecret"}'
# -> { "data": { "user": {...}, "tokens": { "accessToken": "ey..." } } }

TOKEN="ey..."

# Create a category (protected)
curl -X POST localhost:3000/api/categories \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Shoes"}'

# List products (public, paginated + searchable)
curl "localhost:3000/api/products?search=run&page=1&pageSize=12&sort=name_asc"
```

## Adding a new feature (e.g. Orders)

1. Add the table to `supabase/migrations/000X_orders.sql` (reuse `set_updated_at`).
2. Add its `Row/Insert/Update` to `types/database.types.ts` + a domain type in `types/`.
3. Add `schemas/order.schema.ts`.
4. Add `services/order.service.ts` returning `Result<T>`.
5. Add route handlers under `app/api/orders/`.

No existing layer changes.
# backend-CLS
