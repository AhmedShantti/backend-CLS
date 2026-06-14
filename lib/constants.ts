/**
 * Centralized, app-wide constants. Keep magic numbers here so they are defined
 * once and reused across services and route handlers.
 */

/** Pagination defaults — shared by every list service. */
export const PAGINATION = {
  defaultPage: 1,
  defaultPageSize: 12,
  maxPageSize: 100,
} as const;
