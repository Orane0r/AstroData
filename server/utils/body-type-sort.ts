import { BODY_TYPE_MESSAGE_KEYS, CELESTIAL_BODY_TYPES } from '../../shared/constants/db'

import type { CelestialBodyType } from '../../shared/types/db'

/**
 * Ranks body types alphabetically by their translated label for `locale`,
 * accents ignored ("Étoile" sorts as "Etoile"), for SQL CASE ordering.
 *
 * @param translate Translation function resolving a message key for the current locale.
 * @param locale Locale tag passed to the collator.
 * @returns Each body type mapped to its rank, starting at 0.
 */
export function localizedBodyTypeRanks(
  translate: (key: string) => string,
  locale: string
): Record<CelestialBodyType, number> {
  const collator = new Intl.Collator(locale, { sensitivity: 'base' })
  const sorted = [...CELESTIAL_BODY_TYPES].sort((a, b) =>
    collator.compare(
      translate(BODY_TYPE_MESSAGE_KEYS[a].label),
      translate(BODY_TYPE_MESSAGE_KEYS[b].label)
    )
  )

  return Object.fromEntries(sorted.map((type, index) => [type, index])) as Record<CelestialBodyType, number>
}
