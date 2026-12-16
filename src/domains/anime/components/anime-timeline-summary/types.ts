/**
 * Types of the AnimeTimelineSummary overview block.
 *
 * @module domains/anime/components/anime-timeline-summary/types
 */
import type { AnimeWatchOrderEntry } from '@anime/types'

/** Where a window row sits relative to the current title. */
export type TimelineWindowRole = 'previous' | 'current' | 'next' | 'later'

/** One row of the summary window. */
export interface TimelineWindowRow {
  entry: AnimeWatchOrderEntry
  role: TimelineWindowRole
}

/** Props of `timeline-row.astro`. */
export interface TimelineRowProps {
  entry: Pick<
    AnimeWatchOrderEntry,
    | 'href'
    | 'title'
    | 'titleEnglish'
    | 'smallImageUrl'
    | 'type'
    | 'premiered'
    | 'episodes'
  >
  isCurrent?: boolean
  /** Kind prefix of the meta line (branches), e.g. `SIDE`. */
  kindLabel?: string
  /** Text color classes of `kindLabel`. */
  kindClass?: string
}
