/**
 * Pure helpers behind the Overview watch order.
 *
 * @module domains/anime/components/anime-timeline-summary/helpers
 */
import { toWatchPathEntries } from '@anime/components/anime-watch-order/helpers'
import { getBranchKindLabel } from '@anime/components/anime-timeline/helpers'
import type { AnimeTimeline, AnimeWatchOrderEntry } from '@anime/types'
import type { Locale } from '@shared/i18n/locales'
import type { OrderPathEntry } from '@components/order-path'

const yearOf = (premiered: string | null): string | undefined =>
  premiered?.match(/\d{4}/)?.[0]

/**
 * One-line meta for a narrow card: `TV · 2020 · 13 EP` (year only), skipping
 * unknown parts.
 */
export const getCompactTimelineMeta = ({
  type,
  premiered,
  episodes,
}: Pick<AnimeWatchOrderEntry, 'type' | 'premiered' | 'episodes'>): string =>
  [type, yearOf(premiered), episodes ? `${episodes} EP` : undefined]
    .filter(Boolean)
    .join(' · ')

/**
 * The steps of the Overview path: the main path, numbered plainly. A main path
 * of a single title cannot make a path, so its side stories and alternatives
 * follow it, named by kind.
 *
 * @example
 * ```ts
 * toWatchOrderSteps(timeline) // [{ position: 1, meta: 'TV · 2023 · 28 EP' }]
 * ```
 */
export const toWatchOrderSteps = (
  { main, branches }: AnimeTimeline,
  locale?: Locale
): OrderPathEntry[] => {
  const extra = main.length < 2 ? branches : []
  const entries = [
    ...main,
    ...extra.map((branch, index) => ({
      ...branch,
      position: main.length + index + 1,
      isCurrent: false,
    })),
  ]
  return toWatchPathEntries(entries).map((step, index) => {
    const branch = extra[index - main.length]
    const meta = getCompactTimelineMeta(entries[index])
    return {
      ...step,
      label: undefined,
      meta: branch
        ? `${getBranchKindLabel(branch.kind, locale)} · ${meta}`
        : meta,
    }
  })
}
