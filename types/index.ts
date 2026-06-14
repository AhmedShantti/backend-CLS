/** Barrel file — import any domain type from "@/types". */
export type {
  Database,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/types/database.types";
export type { Category, CategoryWithCount } from "@/types/category.types";
export type { Product, ProductWithCategory } from "@/types/product.types";
export type {
  AuthUser,
  Session,
  AuthUserSummary,
  AuthTokens,
} from "@/types/auth.types";
export type { Paginated } from "@/types/common.types";
