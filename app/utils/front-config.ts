import { BODY_TYPE_MESSAGE_KEYS, CELESTIAL_BODY_TYPE_ORDER } from '~~/shared/constants/db'

import { BODY_TYPE_ICONS } from '~/constants/icons'
import type { CelestialBodyType } from '~~/shared/types/db'
import type { Color } from '~/types/color'
import { Unit } from '~~/shared/types/unit'

/**
 * Config for displaying bodies on screen.
 */
type BodyTypeConfig = Record<CelestialBodyType, {
  label: string
  pluralLabel: string
  color: Color
  icon: string
  order: number
}>

/**
 * Must be called in a `setup` function (uses `useI18n`).
 */
export function useBodyTypeConfig(): BodyTypeConfig {
  const { t } = useI18n()

  return {
    'Planet': {
      label: t(BODY_TYPE_MESSAGE_KEYS.Planet.label),
      pluralLabel: t(BODY_TYPE_MESSAGE_KEYS.Planet.plural),
      color: 'primary',
      icon: BODY_TYPE_ICONS.planet,
      order: CELESTIAL_BODY_TYPE_ORDER.Planet
    },
    'Moon': {
      label: t(BODY_TYPE_MESSAGE_KEYS.Moon.label),
      pluralLabel: t(BODY_TYPE_MESSAGE_KEYS.Moon.plural),
      color: 'rock',
      icon: BODY_TYPE_ICONS.moon,
      order: CELESTIAL_BODY_TYPE_ORDER.Moon
    },
    'Asteroid': {
      label: t(BODY_TYPE_MESSAGE_KEYS.Asteroid.label),
      pluralLabel: t(BODY_TYPE_MESSAGE_KEYS.Asteroid.plural),
      color: 'rock',
      icon: BODY_TYPE_ICONS.asteroid,
      order: CELESTIAL_BODY_TYPE_ORDER.Asteroid
    },
    'Comet': {
      label: t(BODY_TYPE_MESSAGE_KEYS.Comet.label),
      pluralLabel: t(BODY_TYPE_MESSAGE_KEYS.Comet.plural),
      color: 'stardust',
      icon: BODY_TYPE_ICONS.comet,
      order: CELESTIAL_BODY_TYPE_ORDER.Comet
    },
    'Dwarf planet': {
      label: t(BODY_TYPE_MESSAGE_KEYS['Dwarf planet'].label),
      pluralLabel: t(BODY_TYPE_MESSAGE_KEYS['Dwarf planet'].plural),
      color: 'earth',
      icon: BODY_TYPE_ICONS.dwarfPlanet,
      order: CELESTIAL_BODY_TYPE_ORDER['Dwarf planet']
    },
    'Star': {
      label: t(BODY_TYPE_MESSAGE_KEYS.Star.label),
      pluralLabel: t(BODY_TYPE_MESSAGE_KEYS.Star.plural),
      color: 'star',
      icon: BODY_TYPE_ICONS.star,
      order: CELESTIAL_BODY_TYPE_ORDER.Star
    }
  }
}

/**
 * Translated unit labels.
 * Must be called in a `setup` function (uses `useI18n`).
 */
export function useUnitConfig(): Record<Unit, string> {
  const { t } = useI18n()

  return {
    [Unit.Kilogram]: t('units.kg'),
    [Unit.SolarMass]: t('units.solarMass'),
    [Unit.Kilometer]: t('units.km'),
    [Unit.SolarRadius]: t('units.solarRadius'),
    [Unit.CubicKilometer]: t('units.km3'),
    [Unit.Celsius]: t('units.C')
  }
}
