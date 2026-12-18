/**
 * Parental `safe` floor check of one manga by id.
 *
 * @module domains/manga/repositories/manga-safety/repository
 */
import { db } from '@db/client'
import { manga } from '@db/schemas/manga'
import { eq } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'

export const mangaSafetyRepository = {
  /**
   * @returns `true` only when the manga exists and passes the `safe` floor
   *   (stored `is_adult` flag); an unknown id fails closed
   * @throws {InfraError} On database failure
   */
  async isSafe(malId: number): Promise<boolean> {
    try {
      const [row] = await db
        .select({ isAdult: manga.isAdult })
        .from(manga)
        .where(eq(manga.malId, malId))
        .limit(1)
      return row !== undefined && !row.isAdult
    } catch (error) {
      throw dbError('[MANGA_IS_SAFE]', { malId }, error)
    }
  },
}
