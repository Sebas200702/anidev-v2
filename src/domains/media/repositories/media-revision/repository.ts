/**
 * Reads the registry of entities whose pictures changed.
 *
 * @module domains/media/repositories/media-revision/repository
 */
import { db } from '@db/client'
import { mediaRevision } from '@db/schemas/media-revision'
import { wrapDb } from '@shared/errors/db-errors'
import { and, eq, sql } from 'drizzle-orm'
import type { EntityRevisionRow } from '@utils/entity-revision'

const columns = {
  entityType: mediaRevision.entityType,
  entityId: mediaRevision.entityId,
  revision: mediaRevision.revision,
}

export const mediaRevisionRepository = {
  /**
   * Oldest transaction still running: every row a later read can miss was
   * written by this one or a newer one, however long it takes to commit.
   *
   * @throws {DbError} When the query fails
   */
  readXmin(): Promise<string> {
    return wrapDb('[READ_MEDIA_REVISION_XMIN]', {}, async () => {
      const { rows } = await db.execute<{ xmin: string }>(
        sql`SELECT pg_snapshot_xmin(pg_current_snapshot())::text AS xmin`
      )
      return rows[0].xmin
    })
  },

  /**
   * All rows, or those written since the transaction `xmin`.
   *
   * @throws {DbError} When the query fails
   */
  readSince(xmin?: string): Promise<EntityRevisionRow[]> {
    return wrapDb('[READ_MEDIA_REVISIONS]', { xmin }, async () =>
      db
        .select(columns)
        .from(mediaRevision)
        .where(xmin ? sql`${mediaRevision.xid} >= ${xmin}::xid8` : undefined)
    )
  },

  /**
   * The revision of one entity, `0` when its pictures never changed.
   *
   * @throws {DbError} When the query fails
   */
  readOne(entityType: string, entityId: number): Promise<number> {
    return wrapDb(
      '[READ_MEDIA_REVISION]',
      { entityType, entityId },
      async () => {
        const [row] = await db
          .select(columns)
          .from(mediaRevision)
          .where(
            and(
              eq(mediaRevision.entityType, entityType),
              eq(mediaRevision.entityId, entityId)
            )
          )
        return row?.revision ?? 0
      }
    )
  },
}
