export const CELESTIAL_BODY_TYPES = ['Planet', 'Moon', 'Star', 'Asteroid', 'Comet', 'Dwarf planet'] as const

/**
 * Default order of body types when there is no sort parameter in the query.
 */
export const CELESTIAL_BODY_TYPE_ORDER: Record<CelestialBodyType, number> = {
  'Planet': 1,
  'Moon': 2,
  'Asteroid': 3,
  'Comet': 4,
  'Dwarf planet': 5,
  'Star': 6
}

/**
 * Maps celestial body types to their translation paths for labels and plural labels.
 */
export const BODY_TYPE_MESSAGE_KEYS = {
  'Planet': { label: 'body_types.planet', plural: 'body_types.plural.planet' },
  'Moon': { label: 'body_types.moon', plural: 'body_types.plural.moon' },
  'Asteroid': { label: 'body_types.asteroid', plural: 'body_types.plural.asteroid' },
  'Comet': { label: 'body_types.comet', plural: 'body_types.plural.comet' },
  'Dwarf planet': { label: 'body_types.dwarf_planet', plural: 'body_types.plural.dwarf_planet' },
  'Star': { label: 'body_types.star', plural: 'body_types.plural.star' }
} as const satisfies Record<CelestialBodyType, { label: string, plural: string }>

export const BODY_TYPES_WITH_MOONS: Set<CelestialBodyType> = new Set(['Planet', 'Dwarf planet'])
