import type { APIRequestContext, Locator } from '@playwright/test'
import { expect, test } from '@nuxt/test-utils/playwright'

type BodySummary = {
  slug: string
  name: string
  imageUrl: string | null
}

const SVG_SELECTOR = 'svg[viewBox="-30 -30 160 160"]'

/**
 * The default catalog page: one entry per table row, in display order.
 */
async function firstPageBodies(request: APIRequestContext): Promise<BodySummary[]> {
  const response = await request.get('/api/celestial-bodies?page=1&pageSize=20')
  expect(response.ok()).toBe(true)

  return (await response.json()).data as BodySummary[]
}

function readVisualSignature(svg: Locator) {
  return svg.evaluate((element) => {
    const nodes = [...element.querySelectorAll('path, circle')]
    return nodes.map(node =>
      node.getAttribute('d')
      ?? [node.getAttribute('cx'), node.getAttribute('cy'), node.getAttribute('r')].join(',')
    ).join('|')
  })
}

test('catalog shows images when present and SVG models otherwise', async ({ page, goto, request }) => {
  const bodies = await firstPageBodies(request)
  const imageIndex = bodies.findIndex(body => body.imageUrl)
  const svgIndex = bodies.findIndex(body => !body.imageUrl)

  expect(imageIndex, 'the fixture needs a body with an image').toBeGreaterThanOrEqual(0)
  expect(svgIndex, 'the fixture needs a body without an image').toBeGreaterThanOrEqual(0)

  await goto('/catalog', { waitUntil: 'hydration' })

  const rows = page.locator('tbody tr')
  await expect(rows.nth(svgIndex).locator(SVG_SELECTOR)).toBeVisible()
  await expect(rows.nth(svgIndex).locator('img')).toHaveCount(0)
  await expect(rows.nth(imageIndex).locator('img')).toHaveCount(1)
  await expect(rows.nth(imageIndex).locator(SVG_SELECTOR)).toHaveCount(0)
})

test('body sheet falls back to the SVG model only when there is no image', async ({ page, goto, request }) => {
  const bodies = await firstPageBodies(request)
  const withImage = bodies.find(body => body.imageUrl)
  const withoutImage = bodies.find(body => !body.imageUrl)

  if (!withImage || !withoutImage) {
    throw new Error('the seed needs both a body with an image and one without')
  }

  await goto(`/catalog/${withImage.slug}`, { waitUntil: 'hydration' })
  await expect(page.getByRole('heading', { level: 1, name: withImage.name })).toBeVisible()
  const heroImage = page.locator('main img').first()
  await expect(heroImage).toBeVisible()
  expect(await heroImage.getAttribute('alt')).toBe(withImage.name)
  await expect(page.locator(SVG_SELECTOR)).toHaveCount(0)

  await goto(`/catalog/${withoutImage.slug}`, { waitUntil: 'hydration' })
  await expect(page.getByRole('heading', { level: 1, name: withoutImage.name })).toBeVisible()
  const svg = page.locator(SVG_SELECTOR)
  await expect(svg).toBeVisible()

  const before = await readVisualSignature(svg)
  await page.reload()
  await expect(svg).toBeVisible()
  expect(await readVisualSignature(svg)).toBe(before)
})
