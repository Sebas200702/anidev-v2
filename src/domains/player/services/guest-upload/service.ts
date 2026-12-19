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
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { LOCAL_PROGRESS_KEY } from '@player/constants'
import { PROGRESS_META_PREFIX } from '@player/engines/manga/constants'
import {
  migrateLegacyProgress,
  scopedKeyPrefix,
  scopedStorageKey,
} from '@player/utils/storage-scope'
import { withSessionRecovery } from '@utils/ensure-session'

const ENDPOINT = '/api/user/import-local'
const DONE_KEY_PREFIX = `anidev:guest-upload:v${CACHE_VERSIONS.guestUpload}:`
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

type Row = Record<string, unknown> & { updatedAt: number }

const read = (key: string): Record<string, Row> => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

const newest = (rows: Row[]): Row[] =>
  rows.toSorted((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_ITEMS)

/**
 * Guest positions of this device, read straight from the `:guest` keys. The
 * server bounds and validates every field; only rows that cannot be sent at
 * all (no numeric id, position or time) are dropped here.
 */
const buildBody = () => {
  migrateLegacyProgress()
  const episodes = Object.entries(
    read(scopedStorageKey(LOCAL_PROGRESS_KEY, null))
  ).flatMap(([key, { seconds, duration, updatedAt }]) => {
    const [animeId, episodeNumber] = key.split(':').map(Number)
    return Number.isInteger(animeId) &&
      Number.isInteger(episodeNumber) &&
      typeof seconds === 'number' &&
      typeof updatedAt === 'number'
      ? [
          {
            animeId,
            episodeNumber,
            seconds,
            ...(typeof duration === 'number' && duration > 0 && { duration }),
            updatedAt,
          },
        ]
      : []
  })
  const prefix = scopedKeyPrefix(PROGRESS_META_PREFIX, null)
  const manga = Object.keys(localStorage)
    .filter((key) => key.startsWith(prefix))
    .map((key) => read(key) as unknown as Row)
    .filter((r) => typeof r.chapterNumber === 'number')
    .filter((r) => typeof r.updatedAt === 'number')
  return { episodes: newest(episodes as Row[]), manga: newest(manga) }
}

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
