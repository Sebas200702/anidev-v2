/**
 * Data access for merged duplicate artists (`artist.merged_into`).
 *
 * @module domains/music/repositories/artist-merge/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import { keptArtistSql } from './sql'

export const artistMergeRepository = {
  /**
   * The artist kept in place of a merged one.
   *
   * @returns `undefined` when `id` is not merged
   * @throws {InfraError} On database failure
   */
  async getKeptId(id: number): Promise<number | undefined> {
    return wrapDb('[GET_KEPT_ARTIST]', { id }, async () => {
      const { rows } = await db.execute<{ id: number }>(keptArtistSql(id))
      return rows[0]?.id
    })
  },
}
