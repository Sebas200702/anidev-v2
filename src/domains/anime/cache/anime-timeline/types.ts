/**
 * Types of the cached timeline payload.
 *
 * @module domains/anime/cache/anime-timeline/types
 */
import type {
  TimelineBranchRow,
  TimelineStoryEdge,
} from '@anime/repositories/anime-timeline'
import type { WatchOrderRow } from '@anime/repositories/anime-watch-order'

/**
 * Order-independent rows behind a timeline.
 *
 * @remarks
 * Release/story ordering, branch mapping and the empty-timeline rules run in
 * memory after the cache, so `?order=story` shares the entry. `chain` is `[]`
 * when the title is missing from its own chain (parental floor).
 */
export interface AnimeTimelineData {
  chain: WatchOrderRow[]
  branchRows: TimelineBranchRow[]
  edges: TimelineStoryEdge[]
}
