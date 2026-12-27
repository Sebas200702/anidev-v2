/**
 * Reads the registry of entities whose pictures changed.
 *
 * @module domains/media/repositories/media-revision/repository
 */
import { db } from '@db/client'
import { mediaRevision } from '@db/schemas/media-revision'
import { wrapDb } from '@shared/errors/db-errors'
import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { EntityRevisionRow } from '@utils/entity-revision'

const columns = {
  entityType: mediaRevision.entityType,
  entityId: mediaRevision.entityId,
  /** Raised by every committed entry, and kept by compaction. */
  revision:
    sql<number>`(max(${mediaRevision.revision}) + sum(${mediaRevision.weight}))::bigint`.mapWith(
      Number
    ),
}
const byEntity = [mediaRevision.entityType, mediaRevision.entityId] as const

/** Entities with an entry written since the transaction `xmin`. */
const writtenSince = (xmin: string): SQL =>
  sql`(${mediaRevision.entityType}, ${mediaRevision.entityId}) IN (
    SELECT entity_type, entity_id FROM media_revision
    WHERE xid >= ${xmin}::xid8)`

const readEntity = async (entityType: string, entityId: number) => {
  const [row] = await db
    .select(columns)
    .from(mediaRevision)
    .where(
      and(
        eq(mediaRevision.entityType, entityType),
        eq(mediaRevision.entityId, entityId)
      )
    )
    .groupBy(...byEntity)
  return row?.revision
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
        .where(xmin ? writtenSince(xmin) : undefined)
        .groupBy(...byEntity)
    )
  },

  /**
   * The revision of one entity; the `*` baseline when it has no entry, `0`
   * when nothing is installed.
   *
   * @throws {DbError} When the query fails
   */
  readOne(entityType: string, entityId: number): Promise<number> {
    return wrapDb(
      '[READ_MEDIA_REVISION]',
      { entityType, entityId },
      async () =>
        (await readEntity(entityType, entityId)) ??
        (await readEntity('*', 0)) ??
        0
    )
  },
}
