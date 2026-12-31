import type { APIRequestContext } from '@playwright/test'
import { resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { expect, test } from '@nuxt/test-utils/playwright'

const DATABASE_URL = `file:${resolve('.data/db/sqlite.db')}`
const STAR_SLUG = 'sort-test-star'
const PLANET_SLUG = 'sort-test-planet'

type ApiBody = {
  slug: string
  star?: { radiusSolar: number | null }
}

async function cleanupSortFixtures() {
  const client = createClient({ url: DATABASE_URL })

  try {
    const ids = await client.execute({
      sql: 'SELECT id FROM catalog_objects WHERE slug IN (?, ?)',
      args: [STAR_SLUG, PLANET_SLUG]
    })

    for (const row of ids.rows) {
      const objectId = row.id
      await client.execute({ sql: 'DELETE FROM stars WHERE objectId = ?', args: [objectId] })
      await client.execute({ sql: 'DELETE FROM solar_system_bodies WHERE objectId = ?', args: [objectId] })
    }

    await client.execute({
      sql: 'DELETE FROM catalog_objects WHERE slug IN (?, ?)',
      args: [STAR_SLUG, PLANET_SLUG]
    })
  } finally {
    client.close()
  }
}

async function insertSortFixtures() {
  const client = createClient({ url: DATABASE_URL })

  try {
    await client.execute({
      sql: 'INSERT INTO catalog_objects (name, slug, type) VALUES (?, ?, ?)',
      args: ['Sort Test Star', STAR_SLUG, 'Star']
    })
    await client.execute({
      sql: 'INSERT INTO catalog_objects (name, slug, type) VALUES (?, ?, ?)',
      args: ['Sort Test Planet', PLANET_SLUG, 'Planet']
    })

    const [{ id: starObjectId }, { id: planetObjectId }] = await Promise.all([
      client.execute({ sql: 'SELECT id FROM catalog_objects WHERE slug = ?', args: [STAR_SLUG] }),
      client.execute({ sql: 'SELECT id FROM catalog_objects WHERE slug = ?', args: [PLANET_SLUG] })
    ]).then(results => results.map(result => result.rows[0]!))

    await client.execute({
      sql: `INSERT INTO stars (
        objectId, hygId, raDeg, decDeg, apparentMag, absoluteMag, luminositySolar, radiusSolar, massSolar, temperatureK
      ) VALUES (?, ?, 0, 0, 0, 0, 1, 1, 1, 6000)`,
      args: [starObjectId!, 999_999_001]
    })

    await client.execute({
      sql: `INSERT INTO solar_system_bodies (
        objectId, meanRadiusKm, massKg, volumeKm3, densityGCm3, gravityMS2,
        averageTemperatureK, sideralOrbitDays, sideralRotationHours, axialTiltDeg, semimajorAxisKm
      ) VALUES (?, 500000, 1e30, 1000, 0, 0, 300, 0, 0, 0, 1e8)`,
      args: [planetObjectId!]
    })
  } finally {
    client.close()
  }
}

async function fetchSortedSlugs(request: APIRequestContext, query: string): Promise<string[]> {
  const response = await request.get(`/api/celestial-bodies?search=sort+test&${query}`)
  const body = await response.text()
  expect(response.ok(), body).toBe(true)

  const { data } = JSON.parse(body) as { data: ApiBody[] }
  return data.map(body => body.slug)
}

test('returns 400 for an invalid sortBy or sortOrder', async ({ request }) => {
  const badColumn = await request.get('/api/celestial-bodies?sortBy=weather')
  expect(badColumn.status()).toBe(400)

  const badOrder = await request.get('/api/celestial-bodies?sortBy=name&sortOrder=sideways')
  expect(badOrder.status()).toBe(400)

  const badLocale = await request.get('/api/celestial-bodies?locale=xx')
  expect(badLocale.status()).toBe(400)
})

test('sorts stars and solar system bodies on the same scale, nulls last', async ({ request }) => {
  await cleanupSortFixtures()
  await insertSortFixtures()

  try {
    // Sun radius in km is 695508 > 500000.
    expect(await fetchSortedSlugs(request, 'sortBy=radius&sortOrder=desc')).toEqual([STAR_SLUG, PLANET_SLUG])

    // Default order is ascending.
    expect(await fetchSortedSlugs(request, 'sortBy=radius')).toEqual([PLANET_SLUG, STAR_SLUG])

    // Star 6000 K > planet 300 K.
    expect(await fetchSortedSlugs(request, 'sortBy=temperature&sortOrder=desc')).toEqual([STAR_SLUG, PLANET_SLUG])
    expect(await fetchSortedSlugs(request, 'sortBy=temperature&sortOrder=asc')).toEqual([PLANET_SLUG, STAR_SLUG])

    // Stars have no distance: null values must stay last in both directions.
    expect(await fetchSortedSlugs(request, 'sortBy=distance&sortOrder=asc')).toEqual([PLANET_SLUG, STAR_SLUG])
    expect(await fetchSortedSlugs(request, 'sortBy=distance&sortOrder=desc')).toEqual([PLANET_SLUG, STAR_SLUG])
  } finally {
    await cleanupSortFixtures()
  }
})

test('sorts type by the localized label, ignoring accents', async ({ request }) => {
  await cleanupSortFixtures()
  await insertSortFixtures()

  try {
    // FR: "Planète" > "Étoile" (accent ignored). EN: "Star" > "Planet".
    expect(await fetchSortedSlugs(request, 'sortBy=type&sortOrder=desc&locale=fr')).toEqual([PLANET_SLUG, STAR_SLUG])
    expect(await fetchSortedSlugs(request, 'sortBy=type&sortOrder=desc&locale=en')).toEqual([STAR_SLUG, PLANET_SLUG])
  } finally {
    await cleanupSortFixtures()
  }
})
