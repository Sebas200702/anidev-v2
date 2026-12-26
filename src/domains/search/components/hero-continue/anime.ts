/**
 * The episode an anime's hero button continues with.
 *
 * @module domains/search/components/hero-continue/anime
 * @remarks
 * The newest of the account's rows and this device's entry wins; a finished
 * episode hands over to the next one, and after the last one there is nothing
 * to continue.
 */
import { isReleased } from '@anime/utils/episode-release'
import type { ContinueFetch } from '@search/components/continue-shelf/account'
import { fetchEpisodeStill } from '@search/components/continue-shelf/episode-still'
import { isFinishedPosition } from '@search/components/continue-shelf/finished'
import { readLocalAnime } from '@search/components/continue-shelf/local'
import { canReadAccount } from './synced'
import type { AnimeResume } from './types'

/** More than the device keeps, so no title is cut off. */
const ALL_ENTRIES = 10_000

interface Position {
  number: number
  seconds: number
  duration: number
  completed: boolean
  updatedAt: number
}

interface AccountRow {
  episodeNumber?: unknown
  progressSeconds?: unknown
  durationSeconds?: unknown
  completed?: unknown
  updatedAt?: unknown
}

const toPosition = (row: AccountRow): Position | null =>
  typeof row?.episodeNumber === 'number' &&
  typeof row.progressSeconds === 'number'
    ? {
        number: row.episodeNumber,
        seconds: row.progressSeconds,
        duration: Number(row.durationSeconds) || 0,
        completed: row.completed === true,
        updatedAt: Date.parse(String(row.updatedAt)) || 0,
      }
    : null

const readAccount = async (
  malId: number,
  fetchImpl: ContinueFetch
): Promise<Position[]> => {
  if (!(await canReadAccount())) return []
  try {
    const response = await fetchImpl(
      `/api/user/watch-progress?animeId=${malId}`,
      { credentials: 'same-origin' }
    )
    if (!response.ok) return []
    const { data } = (await response.json()) as { data?: unknown }
    const rows = Array.isArray(data) ? (data as AccountRow[]) : []
    return rows.map(toPosition).filter((row): row is Position => row !== null)
  } catch {
    return []
  }
}

/** Where to continue `malId`, or `null` to keep "Watch Now". */
export const loadAnimeResume = async (
  malId: number,
  fetchImpl: ContinueFetch = (input, init) => fetch(input, init)
): Promise<AnimeResume | null> => {
  const account = await readAccount(malId, fetchImpl)
  const device = readLocalAnime(ALL_ENTRIES)
    .filter((entry) => entry.malId === malId)
    .map((entry) => ({ ...entry, completed: false }))
  const latest = [...account, ...device].toSorted(
    (a, b) => b.updatedAt - a.updatedAt
  )[0]
  if (!latest) return null
  const { number, seconds, duration, completed } = latest
  if (completed || isFinishedPosition(seconds, duration)) {
    const next = await fetchEpisodeStill(fetchImpl, malId, number + 1)
    return next && isReleased(next.release ?? null, Date.now())
      ? { number: number + 1, share: 0 }
      : null
  }
  return { number, share: duration > 0 ? seconds / duration : 0 }
}
