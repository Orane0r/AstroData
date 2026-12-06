import type { Page } from '@playwright/test'
import { expect, test } from '@nuxt/test-utils/playwright'

const TOGGLE_NAME = /Voir en 3D|View in 3D/

/** Records the bundled texture files the browser actually asks for. */
function trackTextureRequests(page: Page) {
  const paths: string[] = []

  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    // Wikimedia serves the body photo: only the bundled texture comes from the app itself.
    if (request.url().includes('wikimedia.org') || !/\.jpe?g$/i.test(path)) {
      return
    }
    paths.push(path)
  })

  return paths
}

/**
 * `app/assets/textures/<slug>.jpg` is the manifest: the file exists for jupiter and not for
 * phobos, so the button is the observable proof that the build-time glob drives the UI.
 */
test('shows the 3D view only for a body with a texture', async ({ page, goto }) => {
  const textures = trackTextureRequests(page)

  await goto('/catalog/jupiter', { waitUntil: 'hydration' })

  const toggle = page.getByRole('button', { name: TOGGLE_NAME })
  await expect(toggle).toBeVisible()
  // The viewer is lazy: no canvas (and no three.js chunk) before the click.
  await expect(page.locator('canvas')).toHaveCount(0)

  await toggle.click()
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 })
  // Vite hashes the emitted file, so assert the slug rather than the full path.
  await expect.poll(() => textures.some(path => path.includes('jupiter'))).toBe(true)

  await goto('/catalog/phobos', { waitUntil: 'hydration' })
  await expect(page.getByRole('button', { name: TOGGLE_NAME })).toHaveCount(0)
})

/**
 * `shared/constants/textures.ts` declares the attributes: `isArtistic` for the fictional dwarf-planet
 * textures. Only the illustration is flagged, and only on hover.
 */
test('shows the artist caption on hover, for an artistic texture only', async ({ page, goto }) => {
  await goto('/catalog/ceres', { waitUntil: 'hydration' })
  await page.getByRole('button', { name: TOGGLE_NAME }).click()

  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible({ timeout: 15_000 })

  const caption = page.getByText(/Vue d'artiste|Artist's view/)
  await expect(caption).toHaveCSS('opacity', '0')

  await canvas.hover()
  await expect(caption).toHaveCSS('opacity', '1')

  await goto('/catalog/jupiter', { waitUntil: 'hydration' })
  await page.getByRole('button', { name: TOGGLE_NAME }).click()
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText(/Vue d'artiste|Artist's view/)).toHaveCount(0)
})
