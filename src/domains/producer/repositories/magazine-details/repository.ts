/**
 * @module producer/repositories/magazine-details
 *
 * The `magazine` tables: a magazine's own data, never the company's that shares
 * its MAL number.
 */
import { db } from '@db/client'
import { magazineExternalId } from '@db/schemas/entity-external-id'
import { magazineExternalLink } from '@db/schemas/entity-external-link'
import { magazineFact } from '@db/schemas/entity-fact'
import { magazine } from '@db/schemas/magazine'
import type { FactRow } from '@people/utils/entity-facts'
import type { ExternalIdRow } from '@people/utils/external-id-links'
import type { StoredLink } from '@people/utils/external-links'
import { wrapDb } from '@shared/errors/db-errors'
import { asc, eq } from 'drizzle-orm'
import type { MagazineRow } from './types'

const ROW_LIMIT = 200

export const magazineDetailsRepository = {
  /** `undefined` until the magazine has its own row. */
  async getMagazine(malId: number): Promise<MagazineRow | undefined> {
    return wrapDb('[GET_MAGAZINE]', { malId }, async () => {
      const rows = await db
        .select({
          malId: magazine.malId,
          name: magazine.name,
          nameNative: magazine.nameNative,
          publisher: magazine.publisher,
          demographic: magazine.demographic,
          established: magazine.established,
          website: magazine.website,
        })
        .from(magazine)
        .where(eq(magazine.malId, malId))
        .limit(1)
      return rows[0]
    })
  },

  async getFacts(malId: number): Promise<FactRow[]> {
    return wrapDb('[GET_MAGAZINE_FACTS]', { malId }, async () => {
      return await db
        .select({ kind: magazineFact.kind, value: magazineFact.value })
        .from(magazineFact)
        .where(eq(magazineFact.ownerId, malId))
        .orderBy(
          asc(magazineFact.kind),
          asc(magazineFact.position),
          asc(magazineFact.value)
        )
        .limit(ROW_LIMIT)
    })
  },

  async getExternalIds(malId: number): Promise<ExternalIdRow[]> {
    return wrapDb('[GET_MAGAZINE_IDS]', { malId }, async () => {
      return await db
        .select({
          source: magazineExternalId.source,
          value: magazineExternalId.value,
        })
        .from(magazineExternalId)
        .where(eq(magazineExternalId.ownerId, malId))
        .orderBy(asc(magazineExternalId.source), asc(magazineExternalId.value))
        .limit(ROW_LIMIT)
    })
  },

  async getLinks(malId: number): Promise<StoredLink[]> {
    return wrapDb('[GET_MAGAZINE_LINKS]', { malId }, async () => {
      return await db
        .select({
          site: magazineExternalLink.site,
          url: magazineExternalLink.url,
        })
        .from(magazineExternalLink)
        .where(eq(magazineExternalLink.magazineId, malId))
        .orderBy(asc(magazineExternalLink.id))
        .limit(ROW_LIMIT)
    })
  },
}
