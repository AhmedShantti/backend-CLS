/**
 * Convert an arbitrary string into a URL-safe slug.
 *
 *   "Men's Running Shoes!" -> "mens-running-shoes"
 *
 * Matches the `^[a-z0-9]+(?:-[a-z0-9]+)*$` constraint enforced in the database.
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKD") // split accented chars into base + diacritic
    .replace(/[̀-ͯ]/g, "") // strip diacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "") // drop anything that isn't alphanumeric/space/dash
    .replace(/[\s_-]+/g, "-") // collapse whitespace and underscores into single dash
    .replace(/^-+|-+$/g, ""); // trim leading/trailing dashes
}

/**
 * Append a short suffix to a slug to disambiguate collisions, e.g. when a name
 * already exists. Kept deterministic-friendly: callers pass the suffix.
 *
 *   appendSlugSuffix("shoes", "2") -> "shoes-2"
 */
export function appendSlugSuffix(slug: string, suffix: string): string {
  return `${slug}-${suffix}`;
}
