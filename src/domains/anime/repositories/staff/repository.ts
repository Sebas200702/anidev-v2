/**
 * Data access for staff records.
 *
 * @module domains/anime/repositories/staff/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { dbConfig } from '@db/config'
import { staff } from '@db/schemas/staff'
import { inArray } from 'drizzle-orm'

/**
 * Repository for querying staff rows from the database.
 *
 * @remarks
 * **Table:** `staff` (people: directors, voice actors, etc.)
 *
 * Used by {@link animeStaffService} and {@link animeCharacterService} (voice cast).
 *
 * @see {@link mapAnimeStaff}
 * @see {@link mapAnimeCharacters}
 */
export const staffRepository = {
  /**
   * Loads multiple staff rows by MAL IDs.
   *
   * @param ids - Staff MAL IDs from join tables
   * @returns Matching {@link StaffDB} rows (chunked `IN`, `dbConfig.chunkSize`); `[]` when `ids` is empty
   *
   * @throws {InfraError} (`[GET_MANY_BY_MAL_IDS]`)
   */
  async getManyByMalIds(ids: number[]) {
    try {
      if (!ids.length) return []

      const chunks: number[][] = []
      for (let i = 0; i < ids.length; i += dbConfig.chunkSize) {
        chunks.push(ids.slice(i, i + dbConfig.chunkSize))
      }
      const rows = await Promise.all(
        chunks.map((chunk) =>
          db.select().from(staff).where(inArray(staff.malId, chunk))
        )
      )
      return rows.flat()
    } catch (error) {
      throw dbError('[GET_MANY_BY_MAL_IDS]', { ids }, error)
    }
  },
}
