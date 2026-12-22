import { catalogObjects, solarSystemBodies } from 'hub:db:schema'
import { db } from 'hub:db'
import { eq } from 'drizzle-orm'
import { fetchWikipediaDescription } from '~~/server/services/wikipedia'
import { z } from 'zod'

const querySchema = z.object({
  lang: z.string().regex(/^[a-z]{2,3}$/)
})

export default defineCachedEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const { lang } = await getValidatedQuery(event, querySchema.parse)

  const [body] = await db
    .select({ wikipedia: catalogObjects.wikipedia })
    .from(solarSystemBodies)
    .innerJoin(catalogObjects, eq(solarSystemBodies.objectId, catalogObjects.id))
    .where(eq(catalogObjects.slug, slug!))
    .limit(1)

  return body?.wikipedia ? fetchWikipediaDescription(body.wikipedia, lang) : null
})
