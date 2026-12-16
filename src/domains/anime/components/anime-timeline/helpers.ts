/**
 * Pure helpers behind the AnimeTimeline full view.
 *
 * @module domains/anime/components/anime-timeline/helpers
 */
import type { AnimeTimeline, AnimeTimelineBranchKind } from '@anime/types'
import type { TimelineGroup } from './types'

/**
 * Groups the main path with the branches hanging off each entry, keeping
 * the branches' order. A branch whose anchor is no longer in the chain
 * stays on the first entry instead of disappearing.
 */
export const groupTimelineByAnchor = ({
  main,
  branches,
}: AnimeTimeline): TimelineGroup[] => {
  const groups: TimelineGroup[] = main.map((entry) => ({
    entry,
    branches: [],
  }))
  const byMalId = new Map(groups.map((group) => [group.entry.malId, group]))
  for (const branch of branches) {
    const group = byMalId.get(branch.anchorMalId) ?? groups[0]
    group?.branches.push(branch)
  }
  return groups
}

const KIND_LABELS: Record<AnimeTimelineBranchKind, string> = {
  'side-story': 'Side story',
  alternative: 'Alternative',
}

/** Visible label of a branch kind. */
export const getBranchKindLabel = (kind: AnimeTimelineBranchKind): string =>
  KIND_LABELS[kind]
