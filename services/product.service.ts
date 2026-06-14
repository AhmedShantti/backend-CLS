import type { ListQuery } from "@/schemas/common.schema";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "@/schemas/product.schema";
import type { Product, ProductWithCategory } from "@/types/product.types";
import type { TablesUpdate } from "@/types/database.types";
import type { Paginated } from "@/types/common.types";
import { err, ok, type Result } from "@/utils/result";
import { slugify } from "@/utils/slug";

import { buildPaginated, toRange } from "@/services/pagination";
import type { DbClient } from "@/services/types";

const TABLE = "products";
const UNIQUE_VIOLATION = "23505";
const FK_VIOLATION = "23503";

/** Columns selected for the joined product shape. Defined once, reused. */
const SELECT_WITH_CATEGORY =
  "*, category:categories(id, name, slug)" as const;

/** Extra filters a product listing supports on top of the shared ListQuery. */
export interface ProductListFilters {
  categoryId?: string;
  isActive?: boolean;
}

async function ensureUniqueSlug(
  db: DbClient,
  base: string,
  excludeId?: string,
): Promise<string> {
  let candidate = base;
  let attempt = 1;
  while (attempt < 100) {
    let query = db.from(TABLE).select("id").eq("slug", candidate).limit(1);
    if (excludeId) query = query.neq("id", excludeId);
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) return candidate;
    attempt += 1;
    candidate = `${base}-${attempt}`;
  }
  return `${base}-${Date.now()}`;
}

/** List products with pagination, search, sort, category + active filters. */
export async function listProducts(
  db: DbClient,
  query: ListQuery,
  filters: ProductListFilters = {},
): Promise<Result<Paginated<ProductWithCategory>>> {
  const { page, pageSize, search, sort } = query;
  const { from, to } = toRange(page, pageSize);

  let q = db
    .from(TABLE)
    .select(SELECT_WITH_CATEGORY, { count: "exact" });

  if (search) q = q.ilike("name", `%${search}%`);
  if (filters.categoryId) q = q.eq("category_id", filters.categoryId);
  if (filters.isActive !== undefined) q = q.eq("is_active", filters.isActive);

  switch (sort) {
    case "oldest":
      q = q.order("created_at", { ascending: true });
      break;
    case "name_asc":
      q = q.order("name", { ascending: true });
      break;
    case "name_desc":
      q = q.order("name", { ascending: false });
      break;
    case "newest":
    default:
      q = q.order("created_at", { ascending: false });
      break;
  }

  const { data, error, count } = await q.range(from, to);
  if (error) return err("UNKNOWN", error.message);

  const items = (data ?? []) as unknown as ProductWithCategory[];
  return ok(buildPaginated(items, count ?? 0, page, pageSize));
}

/** Fetch a single product (with its category) by id. */
export async function getProductById(
  db: DbClient,
  id: string,
): Promise<Result<ProductWithCategory>> {
  const { data, error } = await db
    .from(TABLE)
    .select(SELECT_WITH_CATEGORY)
    .eq("id", id)
    .maybeSingle();

  if (error) return err("UNKNOWN", error.message);
  if (!data) return err("NOT_FOUND", "Product not found");
  return ok(data as unknown as ProductWithCategory);
}

function mapWriteError(code: string | undefined): Result<never> | null {
  if (code === UNIQUE_VIOLATION) {
    return err("CONFLICT", "A product with this name already exists", {
      name: "This name is already taken",
    });
  }
  if (code === FK_VIOLATION) {
    return err("VALIDATION", "Selected category does not exist", {
      category_id: "Selected category does not exist",
    });
  }
  return null;
}

/** Create a product with a unique slug. */
export async function createProduct(
  db: DbClient,
  input: CreateProductInput,
): Promise<Result<Product>> {
  const baseSlug = slugify(input.slug ?? input.name);
  if (!baseSlug) return err("VALIDATION", "Could not derive a slug from name");

  let slug: string;
  try {
    slug = await ensureUniqueSlug(db, baseSlug);
  } catch (e) {
    return err("UNKNOWN", e instanceof Error ? e.message : "Database error");
  }

  const { data, error } = await db
    .from(TABLE)
    .insert({
      name: input.name,
      slug,
      description: input.description ?? null,
      price: input.price,
      stock: input.stock,
      category_id: input.category_id ?? null,
      images: input.images,
      is_active: input.is_active,
    })
    .select("*")
    .single();

  if (error) {
    const mapped = mapWriteError(error.code);
    return mapped ?? err("UNKNOWN", error.message);
  }
  return ok(data);
}

/** Update a product, re-deriving the slug when name/slug changes. */
export async function updateProduct(
  db: DbClient,
  id: string,
  input: UpdateProductInput,
): Promise<Result<Product>> {
  const existing = await getProductById(db, id);
  if (!existing.ok) return existing;

  const patch: TablesUpdate<"products"> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.description !== undefined) patch.description = input.description;
  if (input.price !== undefined) patch.price = input.price;
  if (input.stock !== undefined) patch.stock = input.stock;
  if (input.category_id !== undefined) patch.category_id = input.category_id ?? null;
  if (input.images !== undefined) patch.images = input.images;
  if (input.is_active !== undefined) patch.is_active = input.is_active;

  const slugSource = input.slug ?? input.name;
  if (slugSource !== undefined) {
    const baseSlug = slugify(slugSource);
    if (!baseSlug) return err("VALIDATION", "Could not derive a slug");
    try {
      patch.slug = await ensureUniqueSlug(db, baseSlug, id);
    } catch (e) {
      return err("UNKNOWN", e instanceof Error ? e.message : "Database error");
    }
  }

  if (Object.keys(patch).length === 0) {
    const { category: _category, ...product } = existing.data;
    return ok(product);
  }

  const { data, error } = await db
    .from(TABLE)
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    const mapped = mapWriteError(error.code);
    return mapped ?? err("UNKNOWN", error.message);
  }
  return ok(data);
}

/** Delete a product. */
export async function deleteProduct(
  db: DbClient,
  id: string,
): Promise<Result<{ id: string }>> {
  const { error, count } = await db
    .from(TABLE)
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) return err("UNKNOWN", error.message);
  if (!count) return err("NOT_FOUND", "Product not found");
  return ok({ id });
}
