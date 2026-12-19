/**
 * Client-side watch-progress hydration for {@link ItemContext}.
 *
 * @module domains/player/components/ItemContext/progress-script
 * @remarks
 * Episode pages are rendered anonymously in SSR so catalog HTML can be cached
 * at the edge. When `loadClientShell()` confirms a signed-in viewer, this
 * script fetches `GET /api/user/watch-progress?animeId=<malId>` and updates
 * `[data-episode-progress-bar]` width and visibility.
 */
import { loadClientShell } from '@utils/client-session'

const WATCH_PROGRESS_ENDPOINT = '/api/user/watch-progress'
const PROGRESS_CACHE_TTL_MS = 60_000

interface WatchProgressRow {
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

type ProgressFetcher = (url: string, init?: RequestInit) => Promise<Response>

const browserFetch: ProgressFetcher = (url, init) => fetch(url, init)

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

/**
 * Hydrates `[data-episode-progress-bar]` elements for signed-in viewers.
 */
export const hydrateEpisodeProgress = async (
  bars: HTMLElement[],
  isCancelled: () => boolean,
  fetcher: ProgressFetcher = browserFetch
): Promise<void> => {
  const byAnime = new Map<
    number,
    Array<{ bar: HTMLElement; episodeId: number }>
  >()
  for (const bar of bars) {
    const malId = Number(bar.dataset.malId)
    const episodeId = Number(bar.dataset.episodeId)
    if (!Number.isInteger(malId) || malId <= 0) continue
    if (!Number.isInteger(episodeId) || episodeId <= 0) continue
    const list = byAnime.get(malId) ?? []
    list.push({ bar, episodeId })
    byAnime.set(malId, list)
  }
  if (byAnime.size === 0) return

  const shell = await loadClientShell().catch(() => null)
  if (isCancelled() || !shell?.user) return

  await Promise.all(
    Array.from(byAnime.entries()).map(async ([malId, targets]) => {
      const cached = progressCache.get(malId)
      let rows: WatchProgressRow[]
      if (cached && Date.now() < cached.expiresAt) {
        rows = cached.rows
      } else {
        const response = await fetcher(
          `${WATCH_PROGRESS_ENDPOINT}?animeId=${malId}`,
          { credentials: 'same-origin' }
        ).catch(() => null)
        if (isCancelled() || !response?.ok) return
        const body: unknown = await response.json().catch(() => undefined)
        if (isCancelled()) return
        rows = readProgressRows(body)
        progressCache.set(malId, {
          rows,
          expiresAt: Date.now() + PROGRESS_CACHE_TTL_MS,
        })
      }

      for (const { bar, episodeId } of targets) {
        if (bar.isConnected === false) continue
        const row = rows.find((item) => item.episodeId === episodeId)
        const percent = row
          ? computeProgressPercent(row.progressSeconds, row.durationSeconds)
          : null
        if (percent === null) continue
        const fill = bar.querySelector<HTMLElement>(
          '[data-episode-progress-fill]'
        )
        if (fill) fill.style.width = `${percent}%`
        bar.hidden = false
      }
    })
  )
}

/**
 * Mounts watch-progress hydration for any episode progress bars in the DOM.
 */
export const initEpisodeProgress = (): (() => void) => {
  let cancelled = false
  const bars = Array.from(
    document.querySelectorAll<HTMLElement>('[data-episode-progress-bar]')
  )
  if (bars.length > 0) {
    void hydrateEpisodeProgress(bars, () => cancelled)
  }
  return () => {
    cancelled = true
  }
}
