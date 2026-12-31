/**
 * Timeline of a franchise: main sequel path plus one-hop branches.
 *
 * @module domains/anime/types/anime-timeline
 */
import type { AnimeWatchOrderEntry } from './anime-watch-order.d-types'

/** How a branch relates to the main path. */
export type AnimeTimelineBranchKind = 'side-story' | 'alternative'

/** A title one relation hop away from a main-path entry. */
export interface AnimeTimelineBranch extends Omit<
  AnimeWatchOrderEntry,
  'position' | 'isCurrent'
> {
  kind: AnimeTimelineBranchKind
  /** `malId` of the main-path entry this branch hangs off. */
  anchorMalId: number
  /** MAL member count (popularity); `null` when unknown. */
  members: number | null
}

/** Order of the main path. */
export type AnimeTimelineOrder = 'release' | 'story'

/** The universe of an anime; the main path follows `order.active`. */
export interface AnimeTimeline {
  /** Sequel chain; position 1..n in the active order, `isCurrent` set. */
  main: AnimeWatchOrderEntry[]
  branches: AnimeTimelineBranch[]
  order: {
    active: AnimeTimelineOrder
    /** Story order differs from release order (the toggle shows). */
    storyAvailable: boolean
  }
}
