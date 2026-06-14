import { z } from "zod";

import { slugSchema } from "@/schemas/common.schema";

const optionalUuid = z
  .string()
  .uuid("Invalid category")
  .optional()
  .or(z.literal("").transform(() => undefined))
  .or(z.null().transform(() => undefined));

const productBase = {
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(160, "Name must be at most 160 characters")
    .transform((v) => v.trim()),
  description: z
    .string()
    .max(5000, "Description is too long")
    .transform((v) => v.trim())
    .optional()
    .or(z.literal("").transform(() => undefined)),
  // Coerced so it parses from form string inputs.
  price: z.coerce
    .number({ invalid_type_error: "Price must be a number" })
    .min(0, "Price cannot be negative")
    .max(99_999_999, "Price is too large"),
  stock: z.coerce
    .number({ invalid_type_error: "Stock must be a number" })
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .default(0),
  category_id: optionalUuid,
  images: z
    .array(z.string().url("Each image must be a valid URL"))
    .max(10, "A product can have at most 10 images")
    .default([]),
  is_active: z.coerce.boolean().default(true),
  slug: slugSchema.optional(),
};

export const createProductSchema = z.object(productBase);

/** Every field optional for partial updates. */
export const updateProductSchema = z.object({
  name: productBase.name.optional(),
  description: productBase.description,
  price: productBase.price.optional(),
  stock: productBase.stock.optional(),
  category_id: productBase.category_id,
  images: productBase.images.optional(),
  is_active: productBase.is_active.optional(),
  slug: productBase.slug,
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
