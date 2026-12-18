/**
 * The reading position of an account.
 *
 * @module domains/user/services/manga-progress/service
 * @remarks The user id comes from the session, never from the request.
 */
import { mangaProgressRepository } from '@user/repositories/manga-progress'
import type { MangaProgressEntry } from '@user/schemas/manga-progress-schema'

export const mangaProgressService = {
  async save(userId: string, entry: MangaProgressEntry): Promise<void> {
    await mangaProgressRepository.upsert(userId, entry)
  },
}
