/**
 * Cross-cutting types shared by every feature.
 */

/** A page of results plus the metadata needed to render pagination controls. */
export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
