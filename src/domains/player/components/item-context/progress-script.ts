/**
 * Client-side watch-progress hydration for {@link ItemContext}.
 *
 * @module domains/player/components/item-context/progress-script
 * @remarks
 * Episode pages are rendered anonymously in SSR so catalog HTML can be cached
 * at the edge. When `loadClientShell()` confirms a signed-in viewer, this
 * script fetches `GET /api/user/watch-progress?animeId=<malId>` and updates
 * `[data-episode-progress-bar]` width and visibility.
 */
import { loadClientShell } from '@utils/client-session'
import {
  type ProgressFetcher,
  type WatchProgressRow,
  browserFetch,
  computeProgressPercent,
  loadRows,
} from './progress-data'

export { computeProgressPercent, resetProgressCache } from './progress-data'

type ProgressTarget = { bar: HTMLElement; episodeId: number }

/** Fills and reveals each connected bar that has a progress row. */
const paintTargets = (targets: ProgressTarget[], rows: WatchProgressRow[]) => {
  for (const { bar, episodeId } of targets) {
    if (bar.isConnected === false) continue
    const row = rows.find((item) => item.episodeId === episodeId)
    const percent = row
      ? computeProgressPercent(row.progressSeconds, row.durationSeconds)
      : null
    if (percent === null) continue
    const fill = bar.querySelector<HTMLElement>('[data-episode-progress-fill]')
    if (fill) fill.style.width = `${percent}%`
    bar.hidden = false
  }
}

/**
 * Hydrates `[data-episode-progress-bar]` elements for signed-in viewers.
 */
export const hydrateEpisodeProgress = async (
  bars: HTMLElement[],
  isCancelled: () => boolean,
  fetcher: ProgressFetcher = browserFetch
): Promise<void> => {
  const byAnime = new Map<number, ProgressTarget[]>()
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
      const rows = await loadRows(malId, fetcher, isCancelled)
      if (rows) paintTargets(targets, rows)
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
