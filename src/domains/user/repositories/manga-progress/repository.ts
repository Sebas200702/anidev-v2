/**
 * Data access for the reading position of an account.
 *
 * @module domains/user/repositories/manga-progress/repository
 */
import { db } from '@db/client'
import { mangaProgress } from '@db/schemas/manga-progress'
import { dbError } from '@shared/errors/db-errors'
import { mangaNotFound } from '@manga/errors/manga-not-found-error'
import { getForeignKeyTarget } from '@user/utils/foreign-key-violation'
import type { MangaProgressEntry } from '@user/schemas/manga-progress-schema'

export const mangaProgressRepository = {
  /**
   * Replaces the position of one manga: the last device to save wins.
   *
   * @throws {DomainError} `MANGA_NOT_FOUND` (404) when the manga does not exist
   */
  async upsert(userId: string, entry: MangaProgressEntry): Promise<void> {
    const { mangaId, ...position } = entry
    try {
      const updatedAt = new Date()
      await db
        .insert(mangaProgress)
        .values({ userId, mangaId, ...position, updatedAt })
        .onConflictDoUpdate({
          target: [mangaProgress.userId, mangaProgress.mangaId],
          set: { ...position, updatedAt },
        })
    } catch (error) {
      if (getForeignKeyTarget(error)) throw mangaNotFound(mangaId)
      throw dbError('[PUT_MANGA_PROGRESS]', { userId, mangaId }, error)
    }
  },
}
