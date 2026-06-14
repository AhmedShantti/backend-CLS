import type { Tables } from "@/types/database.types";
import type { Category } from "@/types/category.types";

/** A product row exactly as stored in the database. */
export type Product = Tables<"products">;

/**
 * A product joined with its (nullable) category. This is the shape the listing
 * and detail services return so the UI never has to issue a second query.
 */
export interface ProductWithCategory extends Product {
  category: Pick<Category, "id" | "name" | "slug"> | null;
}
