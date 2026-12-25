import { catalogObjects, solarSystemBodies, stars } from 'hub:db:schema'
import { eq } from 'drizzle-orm'
import { isSlug } from '~~/shared/utils/string'
import z from 'zod'

const slugParamSchema = z.object({
  slug: z.string().refine(isSlug, 'Not a canonical slug.')
})

/**
 * Top-level routes under /api/celestial-bodies that are not body slugs.
 * Any new static endpoint there must be listed here.
 */
const STATIC_SEGMENTS = new Set(['averages', 'count', 'types'])

/**
 * Validates every body-scoped route (`/api/celestial-bodies/:slug/...`).
 */
export default defineEventHandler(async (event) => {
  const segments = getRequestURL(event).pathname.split('/').filter(Boolean)

  /**
   * The slug is always the third segment: /api/celestial-bodies/<slug>/...
   * Extra segments, nested paths and trailing slashes can be ignored.
   */
  if (segments[0] !== 'api' || segments[1] !== 'celestial-bodies' || !segments[2]) {
    return
  }

  const rawSlug = segments[2]
  if (STATIC_SEGMENTS.has(rawSlug)) {
    return
  }

  const parsed = slugParamSchema.safeParse({ slug: rawSlug })

  if (!parsed.success) {
    throw createError({
      status: 400,
      statusText: `${rawSlug} is not a valid slug.`
    })
  }

  const { slug } = parsed.data
  const [body] = await db
    .select({
      id: catalogObjects.id,
      bodyId: solarSystemBodies.objectId,
      starId: stars.objectId
    })
    .from(catalogObjects)
    .leftJoin(solarSystemBodies, eq(solarSystemBodies.objectId, catalogObjects.id))
    .leftJoin(stars, eq(stars.objectId, catalogObjects.id))
    .where(eq(catalogObjects.slug, slug))
    .limit(1)

  if (!body) {
    throw createError({
      status: 404,
      statusText: `Celestial body with slug ${slug} not found.`
    })
  }

  /**
   * Every catalog row must have a detail row in one of its child tables, so
   * this indicates corrupted data rather than a missing body.
   */
  if (body.bodyId == null && body.starId == null) {
    throw createError({
      status: 500,
      statusText: `Celestial body with slug ${slug} has no detail row.`
    })
  }
})
