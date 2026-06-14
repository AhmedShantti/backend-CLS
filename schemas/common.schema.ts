import { z } from "zod";

import { PAGINATION } from "@/lib/constants";

/** Reusable slug validator matching the DB CHECK constraint. */
export const slugSchema = z
  .string()
  .min(1, "Slug is required")
  .max(140, "Slug is too long")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug may only contain lowercase letters, numbers and single hyphens",
  );

/**
 * Query params for any paginated + searchable list. Coerced from strings so it
 * can parse straight from URLSearchParams. Reused by products and categories.
 */
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION.defaultPage),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION.maxPageSize)
    .default(PAGINATION.defaultPageSize),
  search: z.string().trim().max(200).optional(),
  sort: z.enum(["newest", "oldest", "name_asc", "name_desc"]).default("newest"),
});

export type ListQuery = z.infer<typeof listQuerySchema>;
