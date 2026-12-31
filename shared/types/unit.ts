export enum Unit {
  Kilogram = 'kg',
  SolarMass = 'solarMass',
  Kilometer = 'km',
  SolarRadius = 'solarRadius',
  CubicKilometer = 'km3',
  Celsius = '°C'
}

/**
 * A value associated with the unit it was stored in, so mixed catalog objects
 * can expose the same kind of indicator without losing their scale.
 */
export type Measurement<U extends Unit = Unit> = {
  value: number
  unit: U
}
