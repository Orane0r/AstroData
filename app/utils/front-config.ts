import { BODY_TYPE_ICONS } from '~/constants/icons'
import { CELESTIAL_BODY_TYPE_ORDER } from '~~/shared/constants/db'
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
      label: t('body_types.planet'),
      pluralLabel: t('body_types.plural.planet'),
      color: 'primary',
      icon: BODY_TYPE_ICONS.planet,
      order: CELESTIAL_BODY_TYPE_ORDER.Planet
    },
    'Moon': {
      label: t('body_types.moon'),
      pluralLabel: t('body_types.plural.moon'),
      color: 'rock',
      icon: BODY_TYPE_ICONS.moon,
      order: CELESTIAL_BODY_TYPE_ORDER.Moon
    },
    'Asteroid': {
      label: t('body_types.asteroid'),
      pluralLabel: t('body_types.plural.asteroid'),
      color: 'rock',
      icon: BODY_TYPE_ICONS.asteroid,
      order: CELESTIAL_BODY_TYPE_ORDER.Asteroid
    },
    'Comet': {
      label: t('body_types.comet'),
      pluralLabel: t('body_types.plural.comet'),
      color: 'stardust',
      icon: BODY_TYPE_ICONS.comet,
      order: CELESTIAL_BODY_TYPE_ORDER.Comet
    },
    'Dwarf planet': {
      label: t('body_types.dwarf_planet'),
      pluralLabel: t('body_types.plural.dwarf_planet'),
      color: 'earth',
      icon: BODY_TYPE_ICONS.dwarfPlanet,
      order: CELESTIAL_BODY_TYPE_ORDER['Dwarf planet']
    },
    'Star': {
      label: t('body_types.star'),
      pluralLabel: t('body_types.plural.star'),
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
    [Unit.CubicKilometer]: t('units.km3')
  }
}
