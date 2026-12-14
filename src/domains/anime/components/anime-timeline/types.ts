/**
 * Types of the AnimeTimeline full view.
 *
 * @module domains/anime/components/anime-timeline/types
 */
import type { AnimeTimelineBranch, AnimeWatchOrderEntry } from '@anime/types'

/** One main-path entry with the branches attached to it. */
export interface TimelineGroup {
  entry: AnimeWatchOrderEntry
  branches: AnimeTimelineBranch[]
}
