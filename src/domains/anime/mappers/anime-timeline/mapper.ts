/**
 * Maps branch rows into timeline branches.
 *
 * @module domains/anime/mappers/anime-timeline/mapper
 */
import { mapWatchOrderEntries } from '@anime/mappers/anime-watch-order'
import type { TimelineBranchRow } from '@anime/repositories/anime-timeline'
import type { AnimeTimelineBranch, AnimeTimelineBranchKind } from '@anime/types'

/** Most branches a timeline shows. */
export const TIMELINE_MAX_BRANCHES = 24

const KIND_BY_RELATION: Record<string, AnimeTimelineBranchKind> = {
  'Side Story': 'side-story',
  'Spin-off': 'side-story',
  'Alternative Version': 'alternative',
  'Alternative Setting': 'alternative',
}

const timeOf = (row: TimelineBranchRow): number => {
  if (row.airedFrom) {
    const t = new Date(row.airedFrom).getTime()
    if (!Number.isNaN(t)) return t
  }
  return row.year ? Date.UTC(row.year, 0, 1) : Number.POSITIVE_INFINITY
}

/**
 * Turns relation rows into deduped, ordered, capped branches.
 *
 * @param rows - From {@link animeTimelineRepository.getBranches}
 * @param chainMalIds - Main-path titles, which never repeat as branches
 * @returns Branches in airing order (undated last, then `malId`)
 *
 * @remarks
 * A title linked more than once keeps one branch: a side story beats an
 * alternative, otherwise the first anchor in row order wins.
 */
export const mapTimelineBranches = (
  rows: readonly TimelineBranchRow[],
  chainMalIds: ReadonlySet<number>
): AnimeTimelineBranch[] => {
  const picked = new Map<
    number,
    { row: TimelineBranchRow; kind: AnimeTimelineBranchKind }
  >()
  for (const row of rows) {
    const kind = KIND_BY_RELATION[row.relationType]
    if (!kind || chainMalIds.has(row.malId)) continue
    const seen = picked.get(row.malId)
    if (!seen || (seen.kind === 'alternative' && kind === 'side-story')) {
      picked.set(row.malId, { row, kind })
    }
  }

  return [...picked.values()]
    .sort((a, b) => timeOf(a.row) - timeOf(b.row) || a.row.malId - b.row.malId)
    .slice(0, TIMELINE_MAX_BRANCHES)
    .map(({ row, kind }) => {
      const {
        position: _position,
        isCurrent: _isCurrent,
        ...entry
      } = mapWatchOrderEntries([row], -1)[0]
      return {
        ...entry,
        kind,
        anchorMalId: row.anchorMalId,
        members: row.members ?? null,
      }
    })
}
