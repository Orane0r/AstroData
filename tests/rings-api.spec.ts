import { expect, test } from '@nuxt/test-utils/playwright'

type BodyWithRings = {
  slug: string
  rings?: Record<string, unknown>[]
}

test('the list endpoint embeds full planet_rings rows in every body', async ({ request }) => {
  const response = await request.get('/api/celestial-bodies?page=1&pageSize=8')
  expect(response.ok()).toBe(true)

  const { data } = await response.json() as { data: BodyWithRings[] }
  const mercury = data.find(body => body.slug === 'mercury')
  expect(mercury).not.toHaveProperty('rings')

  const bySlug = Object.fromEntries(data.map(body => [body.slug, body.rings]))

  expect(bySlug.mercury).toBeUndefined()
  expect(bySlug.jupiter).toHaveLength(5)
  expect(bySlug.saturn).toHaveLength(7)
  expect(bySlug.uranus).toHaveLength(12)
  expect(bySlug.neptune).toHaveLength(6)
  expect(bySlug.saturn![0]).toMatchObject({
    name: 'D ring',
    innerRadiusKm: 66900,
    outerRadiusKm: 74510
  })
  expect(Object.keys(bySlug.saturn![0]!)).toEqual(expect.arrayContaining([
    'bodyId',
    'opticalDepth',
    'thickness',
    'notes'
  ]))
})

test('the single-body endpoint embeds the same full ring rows', async ({ request }) => {
  const response = await request.get('/api/celestial-bodies/saturn')
  expect(response.ok()).toBe(true)

  const body = await response.json() as BodyWithRings
  expect(body.rings).toHaveLength(7)
  expect(body.rings[0]).toMatchObject({
    name: 'D ring',
    innerRadiusKm: 66900,
    outerRadiusKm: 74510,
    notes: null
  })
  expect(body.rings[0]).toHaveProperty('bodyId')

  const ringless = await request.get('/api/celestial-bodies/mercury')
  expect(ringless.ok()).toBe(true)
  expect(await ringless.json() as BodyWithRings).not.toHaveProperty('rings')
})

test('the old per-body rings endpoint no longer exists', async ({ request }) => {
  const response = await request.get('/api/celestial-bodies/saturn/rings')
  expect(response.status()).toBe(404)
})

test('navigating to a body sheet does not call the old rings endpoint', async ({ page, goto }) => {
  const requestedPaths: string[] = []
  page.on('request', (request) => {
    requestedPaths.push(new URL(request.url()).pathname)
  })

  await goto('/catalog', { waitUntil: 'hydration' })
  await page.locator('tbody tr').filter({ hasText: 'Saturn' }).click()
  await expect(page).toHaveURL(/\/catalog\/saturn$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Saturn' })).toBeVisible()
  await expect.poll(() => requestedPaths.some(path => path.endsWith('/api/celestial-bodies/saturn'))).toBe(true)

  expect(requestedPaths.filter(path => path.endsWith('/rings'))).toEqual([])
})
