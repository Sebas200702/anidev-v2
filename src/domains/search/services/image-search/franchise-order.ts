/**
 * Chronological order and starting point of a franchise (S25).
 *
 * @module domains/search/services/image-search/franchise-order
 */

import type { AnimeDB } from '@anime/types'

const SEASON_RANK: Record<string, number> = {
  winter: 0,
  spring: 1,
  summer: 2,
  fall: 3,
  autumn: 3,
}

const NO_DATE = Number.MAX_SAFE_INTEGER

/** Air start as a sortable number: `aired_from`, else year + season. */
function startOf(row: AnimeDB): number {
  if (row.airedFrom) return new Date(row.airedFrom).getTime()
  if (row.year === null || row.year === undefined) return NO_DATE
  const season = SEASON_RANK[row.season?.toLowerCase() ?? ''] ?? 0
  return Date.UTC(row.year, season * 3, 1)
}

/** Rows in air order; ties break on id so the order is deterministic. */
export function chronological(rows: AnimeDB[]): AnimeDB[] {
  return [...rows].sort((a, b) => startOf(a) - startOf(b) || a.malId - b.malId)
}

/** The earliest TV entry of a chronological list, else its first entry. */
export function startingPoint(ordered: AnimeDB[]): AnimeDB | undefined {
  return (
    ordered.find((r) => r.type?.trim().toLowerCase() === 'tv') ?? ordered[0]
  )
}
