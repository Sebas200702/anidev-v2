/**
 * Hands the guest progress of this device to the anonymous user just created.
 *
 * @module domains/player/services/guest-upload/service
 * @remarks
 * Device-local data stays under the `:guest` namespace (it is never moved), so
 * it is read from there and posted once to `/api/user/import-local`, with the
 * original `updatedAt` so the server's newest-wins rules still hold. A
 * `localStorage` done-flag per anonymous user keeps it to one successful
 * upload; failures (403/429/offline) leave the flag unset and are not retried
 * within the same page, so nothing loops.
 */
import { readLocalProgressEntries } from '@player/engines/episode/progress/local'
import { readLocalMangaRecords } from '@player/engines/manga/progress/local-records'
import { withSessionRecovery } from '@utils/ensure-session'

const ENDPOINT = '/api/user/import-local'
const DONE_KEY_PREFIX = 'anidev:guest-upload:v1:'
/** Server bound per list (contract of `import-local`). */
const MAX_ITEMS = 200

const attempted = new Set<string>()

const isDone = (userId: string): boolean => {
  try {
    return localStorage.getItem(`${DONE_KEY_PREFIX}${userId}`) === '1'
  } catch {
    return true
  }
}

const markDone = (userId: string): void => {
  try {
    localStorage.setItem(`${DONE_KEY_PREFIX}${userId}`, '1')
  } catch {
    // Blocked storage: the page-level latch still prevents a loop.
  }
}

const buildBody = () => ({
  episodes: readLocalProgressEntries(null)
    .slice(0, MAX_ITEMS)
    .map(({ malId, number, seconds, duration, updatedAt }) => ({
      animeId: malId,
      episodeNumber: number,
      seconds,
      ...(duration > 0 ? { duration } : {}),
      updatedAt,
    })),
  manga: readLocalMangaRecords(null)
    .filter((record) => typeof record.chapterNumber === 'number')
    .slice(0, MAX_ITEMS)
    .map((record) => ({
      mangaId: record.mangaId,
      source: record.source,
      chapterId: record.chapterId,
      chapterNumber: record.chapterNumber,
      page: record.page,
      pageCount: record.pageCount,
      updatedAt: record.updatedAt,
    })),
})

/**
 * Uploads the guest progress for `userId` unless it already went up. Never
 * throws.
 */
export const uploadGuestProgress = async (userId: string): Promise<void> => {
  if (isDone(userId) || attempted.has(userId)) return
  attempted.add(userId)
  try {
    const body = buildBody()
    if (body.episodes.length === 0 && body.manga.length === 0) {
      markDone(userId)
      return
    }
    const response = await withSessionRecovery(() =>
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body),
      })
    )
    if (response.ok) markDone(userId)
  } catch {
    // Offline: local data is untouched; a later page tries again.
  }
}

/** Clears the page-level latch (tests). */
export const resetGuestUpload = (): void => attempted.clear()
