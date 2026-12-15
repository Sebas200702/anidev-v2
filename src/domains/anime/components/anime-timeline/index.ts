/**
 * Public exports for the full timeline view.
 *
 * @module domains/anime/components/anime-timeline
 */

export { default as AnimeTimeline } from './anime-timeline.astro'
export { default as TimelineOrderToggle } from './order-toggle.astro'
export { getBranchKindLabel, groupTimelineByAnchor } from './helpers'
export type { TimelineGroup } from './types'
