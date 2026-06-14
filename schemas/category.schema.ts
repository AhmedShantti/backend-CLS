import { z } from "zod";

import { slugSchema } from "@/schemas/common.schema";

/**
 * Base fields for a category. `slug` is optional everywhere — the service
 * generates it from the name when omitted, but callers may override it.
 */
const categoryBase = {
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters")
    .transform((v) => v.trim()),
  description: z
    .string()
    .max(2000, "Description is too long")
    .transform((v) => v.trim())
    .optional()
    .or(z.literal("").transform(() => undefined)),
  image: z
    .string()
    .url("Image must be a valid URL")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  slug: slugSchema.optional(),
};

export const createCategorySchema = z.object(categoryBase);

/** Update allows partial changes; nothing is required except a valid shape. */
export const updateCategorySchema = z.object({
  name: categoryBase.name.optional(),
  description: categoryBase.description,
  image: categoryBase.image,
  slug: categoryBase.slug,
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
