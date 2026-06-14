import type { Tables } from "@/types/database.types";

/** A category row exactly as stored in the database. */
export type Category = Tables<"categories">;

/** Shape returned by list endpoints with an aggregated product count. */
export interface CategoryWithCount extends Category {
  product_count: number;
}
