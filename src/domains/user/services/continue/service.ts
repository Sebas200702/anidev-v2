/**
 * The "continue where you left off" list of an account.
 *
 * @module domains/user/services/continue/service
 * @remarks The user id comes from the session, never from the request.
 */
import {
  CONTINUE_LIMIT,
  mapContinueAnime,
  mapContinueManga,
  shownChapterOf,
  mergeContinue,
} from '@user/mappers/continue'
import { mangaChaptersService } from '@manga/services/manga-chapters'
import { continueRepository } from '@user/repositories/continue'
import { keepAired } from './aired'

export const continueService = {
  /**
   * Takes a title off the list, keeping its progress.
   *
   * @returns The removal date it replaced, or `null`
   */
  async dismiss(userId: string, kind: 'anime' | 'manga', mediaId: number) {
    const previous = await continueRepository.dismiss(userId, kind, mediaId)
    return previous?.toISOString() ?? null
  },

  /** Undoes a removal, keeping the one that was there before (`previousAt`). */
  restore: (
    userId: string,
    kind: 'anime' | 'manga',
    mediaId: number,
    previousAt?: string
  ) =>
    continueRepository.restore(
      userId,
      kind,
      mediaId,
      previousAt ? new Date(previousAt) : null
    ),

  /** Removals of the account, so a device can apply them to its own entries. */
  async dismissed(userId: string) {
    const rows = await continueRepository.findDismissed(userId)
    return rows.map(({ kind, mediaId, dismissedAt }) => ({
      kind,
      id: mediaId,
      at: dismissedAt.toISOString(),
    }))
  },

  /** Latest unfinished episode per anime plus manga in progress, newest first. */
  async list(userId: string, includeAdult = false) {
    const [anime, manga] = await Promise.all([
      continueRepository.findAnime(userId, CONTINUE_LIMIT, includeAdult),
      continueRepository.findManga(userId, CONTINUE_LIMIT, includeAdult),
    ])
    const volumes = await mangaChaptersService
      .resolveVolumes(manga.map(shownChapterOf))
      // Without volumes the cards keep the manga cover.
      .catch(() => [])
    return mergeContinue(
      (await keepAired(anime)).map(mapContinueAnime),
      manga.map((row, at) => mapContinueManga(row, volumes[at]))
    )
  },
}
