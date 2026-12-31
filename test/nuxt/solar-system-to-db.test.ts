import { describe, expect, it } from 'vitest'
import { mapSolarSystemBodiesApiToDb } from '../../server/mappers/db/solar-system-to-db'
import { BodyType, type SolarSystemBodyData } from '../../server/types/solar-system'

const baseBody = {
  id: 'lune',
  name: 'La Lune',
  englishName: 'Moon',
  bodyType: BodyType.Moon,
  avgTemp: 0
} as SolarSystemBodyData

describe('mapSolarSystemBodiesApiToDb', () => {
  it('stores null when the dataset temperature is 0', async () => {
    const { body } = await mapSolarSystemBodiesApiToDb(baseBody, null, null, 'moon')

    expect(body.averageTemperatureK).toBeNull()
  })

  it('keeps a positive dataset temperature', async () => {
    const { body } = await mapSolarSystemBodiesApiToDb(
      { ...baseBody, id: 'terre', englishName: 'Earth', bodyType: BodyType.Planet, avgTemp: 288 },
      null,
      null,
      'earth'
    )

    expect(body.averageTemperatureK).toBe(288)
  })
})
