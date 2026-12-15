/**
 * Public exports for the Overview timeline summary.
 *
 * @module domains/anime/components/anime-timeline-summary
 */

export { default as AnimeTimelineSummary } from './anime-timeline-summary.astro'
export {
  getTimelineSpan,
  getTimelineWindow,
  pickSummaryBranches,
  TIMELINE_ROLE_LABELS,
  TIMELINE_WINDOW_SIZE,
} from './helpers'
export type { TimelineWindowRole, TimelineWindowRow } from './types'
