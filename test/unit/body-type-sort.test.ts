import { describe, expect, it } from 'vitest'
import { BODY_TYPE_MESSAGE_KEYS, CELESTIAL_BODY_TYPES } from '../../shared/constants/db'
import { localizedBodyTypeRanks } from '../../server/utils/body-type-sort'

const LABELS: Record<string, Record<string, string>> = {
  fr: {
    [BODY_TYPE_MESSAGE_KEYS.Planet.label]: 'Planète',
    [BODY_TYPE_MESSAGE_KEYS.Moon.label]: 'Lune',
    [BODY_TYPE_MESSAGE_KEYS.Asteroid.label]: 'Astéroïde',
    [BODY_TYPE_MESSAGE_KEYS.Comet.label]: 'Comète',
    [BODY_TYPE_MESSAGE_KEYS['Dwarf planet'].label]: 'Planète naine',
    [BODY_TYPE_MESSAGE_KEYS.Star.label]: 'Étoile'
  },
  en: {
    [BODY_TYPE_MESSAGE_KEYS.Planet.label]: 'Planet',
    [BODY_TYPE_MESSAGE_KEYS.Moon.label]: 'Moon',
    [BODY_TYPE_MESSAGE_KEYS.Asteroid.label]: 'Asteroid',
    [BODY_TYPE_MESSAGE_KEYS.Comet.label]: 'Comet',
    [BODY_TYPE_MESSAGE_KEYS['Dwarf planet'].label]: 'Dwarf planet',
    [BODY_TYPE_MESSAGE_KEYS.Star.label]: 'Star'
  }
}

function sortedTypes(locale: string) {
  const translate = (key: string) => LABELS[locale]?.[key] ?? key
  const ranks = localizedBodyTypeRanks(translate, locale)
  return [...CELESTIAL_BODY_TYPES].sort((a, b) => ranks[a] - ranks[b])
}

describe('localizedBodyTypeRanks', () => {
  it('sorts French labels alphabetically, ignoring accents', () => {
    expect(sortedTypes('fr')).toEqual([
      'Asteroid',
      'Comet',
      'Star',
      'Moon',
      'Planet',
      'Dwarf planet'
    ])
  })

  it('sorts English labels alphabetically', () => {
    expect(sortedTypes('en')).toEqual([
      'Asteroid',
      'Comet',
      'Dwarf planet',
      'Moon',
      'Planet',
      'Star'
    ])
  })
})
