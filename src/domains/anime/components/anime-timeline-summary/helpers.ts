/**
 * Pure helpers behind the AnimeTimelineSummary overview block.
 *
 * @module domains/anime/components/anime-timeline-summary/helpers
 */
import type { AnimeTimelineBranch, AnimeWatchOrderEntry } from '@anime/types'
import type { TimelineWindowRole, TimelineWindowRow } from './types'

/** Rows the overview summary shows. */
export const TIMELINE_WINDOW_SIZE = 3

const roleOf = (index: number, currentIndex: number): TimelineWindowRole => {
  if (index < currentIndex) return 'previous'
  if (index === currentIndex) return 'current'
  return index === currentIndex + 1 ? 'next' : 'later'
}

/**
 * The compact window of the main path: the current title plus the next two,
 * shifted back so it stays full when the current title is near the end.
 * Without a current title the window starts at the head.
 *
 * @example
 * ```ts
 * getTimelineWindow(main) // [current, next, later]
 * ```
 */
export const getTimelineWindow = (
  main: readonly AnimeWatchOrderEntry[],
  size = TIMELINE_WINDOW_SIZE
): TimelineWindowRow[] => {
  const currentIndex = main.findIndex((entry) => entry.isCurrent)
  const start = Math.max(
    0,
    Math.min(Math.max(currentIndex, 0), main.length - size)
  )
  return main.slice(start, start + size).map((entry, offset) => ({
    entry,
    role: roleOf(start + offset, currentIndex),
  }))
}

/** Visible label of a window row. */
export const TIMELINE_ROLE_LABELS: Record<TimelineWindowRole, string> = {
  previous: 'Previously',
  current: 'Now viewing',
  next: 'Up next',
  later: 'After that',
}

const yearOf = (premiered: string | null): string | undefined =>
  premiered?.match(/\d{4}/)?.[0]

/**
 * One-line meta for a narrow card: `TV · 2020 · 13 EP` (year only), skipping
 * unknown parts.
 */
export const getCompactTimelineMeta = ({
  type,
  premiered,
  episodes,
}: Pick<AnimeWatchOrderEntry, 'type' | 'premiered' | 'episodes'>): string =>
  [type, yearOf(premiered), episodes ? `${episodes} EP` : undefined]
    .filter(Boolean)
    .join(' · ')

/**
 * Airing span of the main path: `2012 – 2022`, a single year, or
 * `undefined` when no title is dated.
 */
export const getTimelineSpan = (
  main: readonly AnimeWatchOrderEntry[]
): string | undefined => {
  const years = main.map((entry) => yearOf(entry.premiered)).filter(Boolean)
  const first = years[0]
  const last = years.at(-1)
  if (!first || !last) return undefined
  return first === last ? first : `${first} – ${last}`
}

/** Branches the overview summary shows. */
export const TIMELINE_SUMMARY_BRANCHES = 3

/**
 * The most popular branches for the summary: `members` descending, unknown
 * counts last, ties kept in the given (airing) order. Input is not mutated.
 */
export const pickSummaryBranches = (
  branches: readonly AnimeTimelineBranch[],
  limit = TIMELINE_SUMMARY_BRANCHES
): AnimeTimelineBranch[] =>
  branches
    .map((branch, index) => ({ branch, index }))
    .toSorted(
      (a, b) =>
        (b.branch.members ?? -1) - (a.branch.members ?? -1) || a.index - b.index
    )
    .slice(0, limit)
    .map(({ branch }) => branch)
