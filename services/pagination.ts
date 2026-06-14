import type { Paginated } from "@/types/common.types";

/** Convert a 1-based page + size into an inclusive Postgres range [from, to]. */
export function toRange(page: number, pageSize: number): {
  from: number;
  to: number;
} {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { from, to };
}

/** Build a Paginated<T> envelope from a result set and an exact total count. */
export function buildPaginated<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): Paginated<T> {
  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 0;
  return {
    items,
    page,
    pageSize,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
