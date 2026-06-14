import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/schemas/category.schema";
import type { ListQuery } from "@/schemas/common.schema";
import type { Category, CategoryWithCount } from "@/types/category.types";
import type { TablesUpdate } from "@/types/database.types";
import type { Paginated } from "@/types/common.types";
import { err, ok, type Result } from "@/utils/result";
import { slugify } from "@/utils/slug";

import { buildPaginated, toRange } from "@/services/pagination";
import type { DbClient } from "@/services/types";

const TABLE = "categories";

/** Postgres unique-violation error code. */
const UNIQUE_VIOLATION = "23505";

/**
 * Ensure a slug is unique by appending -2, -3, ... until it is free.
 * `excludeId` lets an update keep its own current slug.
 */
async function ensureUniqueSlug(
  db: DbClient,
  base: string,
  excludeId?: string,
): Promise<string> {
  let candidate = base;
  let attempt = 1;

  // Bounded loop — in practice resolves in one or two iterations.
  while (attempt < 100) {
    let query = db.from(TABLE).select("id").eq("slug", candidate).limit(1);
    if (excludeId) query = query.neq("id", excludeId);

    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) return candidate;

    attempt += 1;
    candidate = `${base}-${attempt}`;
  }
  // Extremely unlikely fallback.
  return `${base}-${Date.now()}`;
}

/** List categories with pagination, search, sort, and product counts. */
export async function listCategories(
  db: DbClient,
  query: ListQuery,
): Promise<Result<Paginated<CategoryWithCount>>> {
  const { page, pageSize, search, sort } = query;
  const { from, to } = toRange(page, pageSize);

  // products(count) gives us an aggregated product_count per category.
  let q = db
    .from(TABLE)
    .select("*, products(count)", { count: "exact" });

  if (search) {
    q = q.ilike("name", `%${search}%`);
  }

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

  const items: CategoryWithCount[] = (data ?? []).map((row) => {
    const { products, ...category } = row as Category & {
      products: { count: number }[] | null;
    };
    return {
      ...category,
      product_count: products?.[0]?.count ?? 0,
    };
  });

  return ok(buildPaginated(items, count ?? 0, page, pageSize));
}

/** Fetch a single category by id. */
export async function getCategoryById(
  db: DbClient,
  id: string,
): Promise<Result<Category>> {
  const { data, error } = await db
    .from(TABLE)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) return err("UNKNOWN", error.message);
  if (!data) return err("NOT_FOUND", "Category not found");
  return ok(data);
}

/** Lightweight list for populating select inputs (id + name only). */
export async function getCategoryOptions(
  db: DbClient,
): Promise<Result<Pick<Category, "id" | "name">[]>> {
  const { data, error } = await db
    .from(TABLE)
    .select("id, name")
    .order("name", { ascending: true });

  if (error) return err("UNKNOWN", error.message);
  return ok(data ?? []);
}

/** Create a category. Generates a unique slug and rejects duplicate names. */
export async function createCategory(
  db: DbClient,
  input: CreateCategoryInput,
): Promise<Result<Category>> {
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
      image: input.image ?? null,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      return err("CONFLICT", "A category with this name already exists", {
        name: "This name is already taken",
      });
    }
    return err("UNKNOWN", error.message);
  }

  return ok(data);
}

/** Update a category. Re-derives the slug if name or slug changed. */
export async function updateCategory(
  db: DbClient,
  id: string,
  input: UpdateCategoryInput,
): Promise<Result<Category>> {
  const existing = await getCategoryById(db, id);
  if (!existing.ok) return existing;

  const patch: TablesUpdate<"categories"> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.description !== undefined) patch.description = input.description;
  if (input.image !== undefined) patch.image = input.image;

  // Recompute slug if an explicit slug was given or the name changed.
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

  if (Object.keys(patch).length === 0) return ok(existing.data);

  const { data, error } = await db
    .from(TABLE)
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      return err("CONFLICT", "A category with this name already exists", {
        name: "This name is already taken",
      });
    }
    return err("UNKNOWN", error.message);
  }

  return ok(data);
}

/** Delete a category. Products in it have their category_id set to NULL (FK). */
export async function deleteCategory(
  db: DbClient,
  id: string,
): Promise<Result<{ id: string }>> {
  const { error, count } = await db
    .from(TABLE)
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) return err("UNKNOWN", error.message);
  if (!count) return err("NOT_FOUND", "Category not found");
  return ok({ id });
}
