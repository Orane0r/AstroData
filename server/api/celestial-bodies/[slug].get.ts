import { catalogObjects, planetRings, solarSystemBodies, stars } from 'hub:db:schema'

import type { CelestialBodyDetail } from '~~/shared/types/api'
import type { CatalogRow } from '~~/server/mappers/api/catalog-object-to-api'
import { db } from 'hub:db'
import { eq } from 'drizzle-orm'
import { mapCatalogRowToDetail } from '~~/server/mappers/api/catalog-object-to-api'

export default defineEventHandler(async (event): Promise<CelestialBodyDetail> => {
  const slug = getRouterParam(event, 'slug')
  const [row] = await db
    .select({
      object: catalogObjects,
      solar: solarSystemBodies,
      star: stars
    })
    .from(catalogObjects)
    .leftJoin(solarSystemBodies, eq(solarSystemBodies.objectId, catalogObjects.id))
    .leftJoin(stars, eq(stars.objectId, catalogObjects.id))
    .where(eq(catalogObjects.slug, slug!))
    .limit(1)

  /**
   * `row` always exists thanks to the middleware `validation`.
   */
  const catalogRow = row as CatalogRow

  if (catalogRow.solar) {
    const rings = await db
      .select()
      .from(planetRings)
      .where(eq(planetRings.bodyId, catalogRow.solar.objectId))

    return mapCatalogRowToDetail(catalogRow, rings)
  }

  return mapCatalogRowToDetail(catalogRow)
})
