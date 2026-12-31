import { BodyType, type SolarSystemBodyData } from '../../types/solar-system'
import type { CelestialBodyType, NewCatalogObject, NewSolarSystemBody } from '~~/shared/types/db'
import { removeNumberPrefix, reserveUniqueSlug, slugify } from '~~/shared/utils/string'
import { scientificToValue } from '~~/shared/utils/conversion'
import { fetchWikipediaImageUrl } from '../../services/wikipedia'

const BODY_TYPE_MAP: Record<BodyType, CelestialBodyType> = {
  [BodyType.Planet]: 'Planet',
  [BodyType.Moon]: 'Moon',
  [BodyType.DwarfPlanet]: 'Dwarf planet',
  [BodyType.Asteroid]: 'Asteroid',
  [BodyType.Comet]: 'Comet',
  [BodyType.Star]: 'Star'
}

/**
 * Turns dataset data into clean data ready to be inserted in database.
 * @param body Base data.
 * @param parentId Id of the parent's body.
 * @param wikiUrl Wikipedia URL.
 * @param slug Public slug, see {@link buildSlugMap}.
 * @returns Cleaned and mapped data.
 */
export async function mapSolarSystemBodiesApiToDb(
  body: SolarSystemBodyData,
  parentId: number | null,
  wikiUrl: string | null,
  slug: string
): Promise<{ object: NewCatalogObject, body: NewSolarSystemBody }> {
  const safeNumber = (value: unknown, defaultValue: number = 0): number => {
    const num = Number(value)
    return Number.isNaN(num) ? defaultValue : num
  }

  /**
   * The dataset stores `0` for unknown temperatures, it is mapped to `null` so it never counts as a real value.
   */
  const averageTemperatureK = safeNumber(body.avgTemp)
  let imageUrl = null
  if (wikiUrl) {
    imageUrl = await fetchWikipediaImageUrl(wikiUrl)
  }

  return {
    object: {
      parentId,
      name: removeNumberPrefix(body.englishName || '') || removeNumberPrefix(body.name || '') || body.id,
      slug,
      type: BODY_TYPE_MAP[body.bodyType],
      imageUrl,
      wikipedia: wikiUrl
    },
    body: {
      meanRadiusKm: safeNumber(body.meanRadius),
      massKg: body.mass
        ? scientificToValue({ value: body.mass.massValue, exponent: body.mass.massExponent })
        : null,
      volumeKm3: body.vol
        ? scientificToValue({ value: body.vol.volValue, exponent: body.vol.volExponent })
        : null,
      densityGCm3: safeNumber(body.density),
      gravityMS2: safeNumber(body.gravity),
      averageTemperatureK: averageTemperatureK > 0 ? averageTemperatureK : null,
      sideralOrbitDays: safeNumber(body.sideralOrbit),
      sideralRotationHours: safeNumber(body.sideralRotation),
      axialTiltDeg: safeNumber(body.axialTilt),
      semimajorAxisKm: safeNumber(body.semimajorAxis),
      alternativeName: body.alternativeName || null
    }
  }
}

/**
 * Builds the public slug of every body, used as the URL identifier.
 * Uses the slugified English name, falling back to the dataset id when the name
 * is missing, and appends the body type only when two bodies would collide
 * ("Metis" the moon → "metis-moon", "(9) Metis" the asteroid → "metis-asteroid").
 * @param bodies Bodies from the dataset.
 * @returns Map of dataset id to slug.
 */
export function buildSlugMap(bodies: SolarSystemBodyData[]): Map<string, string> {
  const candidates = bodies.map(body => ({
    id: body.id,
    type: slugify(BODY_TYPE_MAP[body.bodyType] ?? body.bodyType),
    base: slugify(removeNumberPrefix(body.englishName)) || body.id
  }))

  const occurrences = new Map<string, number>()
  for (const { base } of candidates) {
    occurrences.set(base, (occurrences.get(base) ?? 0) + 1)
  }

  const used = new Set<string>()
  const slugs = new Map<string, string>()

  for (const { id, type, base } of candidates) {
    const slug = reserveUniqueSlug(base, used, {
      suffix: type,
      forceSuffix: (occurrences.get(base) ?? 0) > 1
    })
    slugs.set(id, slug)
  }

  return slugs
}
