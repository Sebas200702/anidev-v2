/**
 * Watch-progress data access for {@link ItemContext}: TTL cache, response
 * parsing and the percentage computation.
 *
 * @module domains/player/components/item-context/progress-data
 */

const WATCH_PROGRESS_ENDPOINT = '/api/user/watch-progress'
const PROGRESS_CACHE_TTL_MS = 60_000

export interface WatchProgressRow {
  episodeId: number
  progressSeconds: number
  durationSeconds: number | null
}

const progressCache = new Map<
  number,
  { rows: WatchProgressRow[]; expiresAt: number }
>()

/** Clears the in-memory watch-progress cache (tests / sign-out). */
export const resetProgressCache = (): void => {
  progressCache.clear()
}

export type ProgressFetcher = (
  url: string,
  init?: RequestInit
) => Promise<Response>

export const browserFetch: ProgressFetcher = (url, init) => fetch(url, init)

const readProgressRows = (body: unknown): WatchProgressRow[] => {
  if (typeof body !== 'object' || body == null) return []
  const { data } = body as { data?: unknown }
  if (!Array.isArray(data)) return []
  return data.filter(
    (item): item is WatchProgressRow =>
      typeof item === 'object' &&
      item != null &&
      typeof (item as { episodeId?: unknown }).episodeId === 'number' &&
      typeof (item as { progressSeconds?: unknown }).progressSeconds ===
        'number'
  )
}

/**
 * Computes the watched bar percentage (0–100), or `null` when duration is invalid.
 */
export const computeProgressPercent = (
  progressSeconds: number,
  durationSeconds: number | null | undefined
): number | null => {
  if (
    typeof durationSeconds !== 'number' ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0
  ) {
    return null
  }
  return Math.min(
    100,
    Math.max(0, Math.round((progressSeconds / durationSeconds) * 100))
  )
}

/** Rows for one anime: from the TTL cache, else fetched; `null` when unavailable or cancelled. */
export const loadRows = async (
  malId: number,
  fetcher: ProgressFetcher,
  isCancelled: () => boolean
): Promise<WatchProgressRow[] | null> => {
  const cached = progressCache.get(malId)
  if (cached && Date.now() < cached.expiresAt) return cached.rows
  const response = await fetcher(
    `${WATCH_PROGRESS_ENDPOINT}?animeId=${malId}`,
    { credentials: 'same-origin' }
  ).catch(() => null)
  if (isCancelled() || !response?.ok) return null
  const body: unknown = await response.json().catch(() => undefined)
  if (isCancelled()) return null
  const rows = readProgressRows(body)
  progressCache.set(malId, {
    rows,
    expiresAt: Date.now() + PROGRESS_CACHE_TTL_MS,
  })
  return rows
}
