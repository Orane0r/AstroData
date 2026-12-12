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

/** State of the textured mesh, as `ViewerBodySphere` publishes it. */
type SphereState = {
  /** Spin around the (tilted) pole, in radians. */
  y: number
  /** Axial tilt applied to the parent group, in radians. */
  tiltZ: number
  /** `performance.now()`, in milliseconds. */
  t: number
  /** Inner ring radius in body radii, null when the body has no textured ring. */
  ringInner: number | null
  /** Outer ring radius in body radii. */
  ringOuter: number | null
}

/**
 * Neither the spin nor the tilt is visible in the DOM, and `OrbitControls.autoRotate`
 * used to hide the spin behind a camera move. `ViewerBodySphere` publishes a
 * read-only snapshot for this: a production build has no component back-reference
 * (`__vueParentComponent` and `app._instance` are dev-only), so the scene graph is
 * otherwise unreachable.
 */
async function readSphere(page: Page): Promise<SphereState | null> {
  return await page.evaluate(`window.__astroDataSphere ? window.__astroDataSphere() : null`)
}

/**
 * The body turns at its real rotation period (1 h per second), whatever the frame
 * rate. `OrbitControls.autoRotate`, in the three-stdlib version bundled by cientos,
 * applies `autoRotateSpeed` per image: that made Jupiter take 3-4 s instead of
 * 10 s on a 144-165 Hz screen, and no DOM assertion could see it.
 */
test('turns the body at its real rotation period', async ({ page, goto }) => {
  await goto('/catalog/jupiter', { waitUntil: 'hydration' })
  await page.getByRole('button', { name: TOGGLE_NAME }).click()
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 })
  // A hidden page throttles the render loop and coarsens `performance.now()`,
  // which skews the measured period.
  await page.bringToFront()

  // The mesh appears with the texture.
  await expect.poll(() => readSphere(page), { timeout: 15_000 }).not.toBeNull()

  const first = await readSphere(page)
  await page.waitForTimeout(4000)
  const second = await readSphere(page)

  if (!first || !second) {
    throw new Error('ViewerBodySphere did not publish a snapshot')
  }

  const elapsed = (second.t - first.t) / 1000
  const period = elapsed * 2 * Math.PI / (second.y - first.y)

  // Jupiter is prograde...
  expect(second.y).toBeGreaterThan(first.y)
  // ...and turns once in 9.925 s: one simulated hour per second.
  expect(period).toBeGreaterThan(9.925 * 0.9)
  expect(period).toBeLessThan(9.925 * 1.1)
  // Its 3.12° axial tilt is applied to the group that carries the mesh.
  expect(second.tiltZ).toBeCloseTo(3.12 * Math.PI / 180, 2)
})

/**
 * The ring annulus is sized from the `planet_rings` rows the Saturn strip covers
 * (D ring inner edge to F ring), not from a constant in the component.
 */
test('sizes Saturn rings from the seeded data', async ({ page, goto }) => {
  const textures: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (/\.png$/i.test(path)) {
      textures.push(path)
    }
  })

  await goto('/catalog/saturn', { waitUntil: 'hydration' })
  await page.getByRole('button', { name: TOGGLE_NAME }).click()
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 })

  await expect.poll(async () => (await readSphere(page))?.ringOuter ?? null, { timeout: 15_000 })
    .toBeCloseTo(139826 / 58232, 2)

  const state = await readSphere(page)

  expect(state?.ringInner).toBeCloseTo(66900 / 58232, 2)
  expect(state?.ringOuter).toBeCloseTo(139826 / 58232, 2)
  await expect.poll(() => textures.some(path => path.includes('saturn'))).toBe(true)
})
