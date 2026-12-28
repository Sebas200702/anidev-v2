/**
 * Overview "Related" filtering.
 *
 * @module domains/anime/components/anime-details/overview-related
 * @remarks
 * The Overview shows the Watch order before Related, so a related title
 * already on the timeline (main path or branch) is dropped there. The Related tab
 * never uses this: it stays complete.
 */
import type { AnimeRelatedCard, AnimeTimeline } from '@anime/types'

/**
 * Removes titles the watch order already shows.
 *
 * @param related - Resolved related cards
 * @param timeline - Franchise timeline, when the title has one
 * @returns The remaining cards
 *
 * @example
 * ```typescript
 * filterOverviewRelated(related, timeline) // → [...]
 * ```
 */
export const filterOverviewRelated = (
  related: AnimeRelatedCard[],
  timeline?: AnimeTimeline | null
): AnimeRelatedCard[] => {
  const shown = new Set<number>()
  for (const { malId } of timeline?.main ?? []) shown.add(malId)
  for (const { malId } of timeline?.branches ?? []) shown.add(malId)
  return related.filter(({ anime }) => !shown.has(anime.malId))
}
