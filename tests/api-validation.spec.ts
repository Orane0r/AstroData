import { resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { expect, test } from '@nuxt/test-utils/playwright'

const DATABASE_URL = `file:${resolve('.data/db/sqlite.db')}`

test('returns 400 for a non-canonical slug', async ({ request }) => {
  const response = await request.get('/api/celestial-bodies/Not_a_Slug')

  expect(response.status()).toBe(400)
  expect(await response.text()).toContain('Not_a_Slug is not a valid slug.')
})

test('returns 404 for an unknown slug', async ({ request }) => {
  const response = await request.get('/api/celestial-bodies/unknown-body')

  expect(response.status()).toBe(404)
  expect(await response.text()).toContain('Celestial body with slug unknown-body not found.')
})

test('returns 500 for a catalog row with no detail row', async ({ request }) => {
  const slug = 'orphan-body-test'
  const client = createClient({ url: DATABASE_URL })

  await client.execute({
    sql: 'INSERT INTO catalog_objects (name, slug, type) VALUES (?, ?, ?)',
    args: ['Orphan Body Test', slug, 'Planet']
  })

  try {
    const response = await request.get(`/api/celestial-bodies/${slug}`)

    expect(response.status()).toBe(500)
    expect(await response.text()).toContain(`Celestial body with slug ${slug} has no detail row.`)
  } finally {
    await client.execute({
      sql: 'DELETE FROM catalog_objects WHERE slug = ?',
      args: [slug]
    })
    client.close()
  }
})
