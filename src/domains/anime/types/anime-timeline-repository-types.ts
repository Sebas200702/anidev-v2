/**
 * Row types of the timeline repository.
 *
 * @module domains/anime/repositories/anime-timeline/types
 */
import type { WatchOrderRow } from '@anime/repositories/anime-watch-order'

/** A title one relation hop from a chain node, with the link that found it. */
export type TimelineBranchRow = WatchOrderRow & {
  /** Chain node the title hangs off. */
  anchorMalId: number
  /** Raw `anime_relation.relation_type`. */
  relationType: string
  /** `anime.members` (MAL popularity). */
  members: number | null
}

/** A reciprocal Sequel/Prequel link: `fromMalId` comes before `toMalId`. */
export type TimelineStoryEdge = {
  fromMalId: number
  toMalId: number
}
