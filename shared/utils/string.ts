/**
 * Removes a leading number prefix: "123 Name" or "(123) Name" → "Name".
 */
export function removeNumberPrefix(value: string): string {
  return value.replace(/^(?:\d+|\(\d+\))\s+/, '')
}

/**
 * Turns a label into a URL slug: lowercase ASCII letters and digits only,
 * everything else collapsed into single dashes.
 * "2867 Šteins" → "2867-steins", "Hiʻiaka" → "hiiaka".
 */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    // Combining diacritics ("é" → "e", "Š" → "S").
    .replace(/[\u0300-\u036f]/g, '')
    // Apostrophes and ʻokina are dropped rather than replaced by a dash.
    .replace(/[\u02BB\u02BC\u2018\u2019']/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Whether the value already is a canonical slug, i.e. `slugify` leaves it
 * untouched. Keeps validation in sync with generation.
 */
export function isSlug(value: string): boolean {
  return value.length > 0 && slugify(value) === value
}

export type UniqueSlugOptions = {
  /**
   * Suffix added on collision, e.g. the object type.
   */
  suffix: string
  /**
   * Base used when `base` is empty.
   */
  fallback?: string
  /**
   * Append the suffix even to the first occurrence of a duplicated base.
   */
  forceSuffix?: boolean
}

/**
 * Reserves a slug in `used` and returns it. On collision, the suffix is added
 * once ("base-moon"), then numbered ("base-moon-2", "base-moon-3", ...).
 */
export function reserveUniqueSlug(
  base: string,
  used: Set<string>,
  { suffix, fallback, forceSuffix = false }: UniqueSlugOptions
): string {
  const root = base || fallback || suffix
  const suffixed = `${root}-${suffix}`
  let slug = forceSuffix ? suffixed : root

  if (used.has(slug)) {
    slug = suffixed
    let index = 2
    while (used.has(slug)) {
      slug = `${suffixed}-${index}`
      index++
    }
  }

  used.add(slug)
  return slug
}
