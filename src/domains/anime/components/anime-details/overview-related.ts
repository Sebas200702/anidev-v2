/**
 * Overview "Related" filtering.
 *
 * @module domains/anime/components/anime-details/overview-related
 * @remarks
 * The Overview shows the Timeline before Related, so a related title already
 * on the timeline (main path or branch) is dropped there. The Related tab
 * never uses this: it stays complete.
 */
import type { AnimeRelatedCard, AnimeTimeline } from '@anime/types'

/** At or below this many remaining titles, Related renders as a compact row. */
export const COMPACT_RELATED_MAX = 2

/** Result of {@link filterOverviewRelated}. */
export interface OverviewRelated {
  items: AnimeRelatedCard[]
  /** `true` when 1..{@link COMPACT_RELATED_MAX} titles remain. */
  compact: boolean
}

/**
 * Removes titles the timeline already shows and picks the display variant.
 *
 * @param related - Resolved related cards
 * @param timeline - Franchise timeline, when the title has one
 * @returns The remaining cards and whether to render them compactly
 *
 * @example
 * ```typescript
 * filterOverviewRelated(related, timeline) // → { items: [...], compact: true }
 * ```
 */
export const filterOverviewRelated = (
  related: AnimeRelatedCard[],
  timeline?: AnimeTimeline | null
): OverviewRelated => {
  const shown = new Set<number>()
  for (const { malId } of timeline?.main ?? []) shown.add(malId)
  for (const { malId } of timeline?.branches ?? []) shown.add(malId)
  const items = related.filter(({ anime }) => !shown.has(anime.malId))
  return {
    items,
    compact: items.length > 0 && items.length <= COMPACT_RELATED_MAX,
  }
}
