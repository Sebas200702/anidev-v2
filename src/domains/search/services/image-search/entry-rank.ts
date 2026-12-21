/**
 * Ranks the entries of each franchise component by the cues of a Vision LLM
 * identification (S23) plus the per-entry signals (characters, hash, S24).
 *
 * @module domains/search/services/image-search/entry-rank
 */

import type { AnimeDB } from '@anime/types'
import { scoreEntry, tvOrder } from './entry-score'
import type { LlmIdentification } from './vision-llm'

const YEAR = /\b(?:19|20)\d{2}\b/
const SEASON = /\b(winter|spring|summer|fall|autumn)\b/i

/** An entry with its score. */
export type ScoredEntry = {
  row: AnimeDB
  score: number
  /** Nearest-hash bonus included in the score (S24). */
  hashBonus?: number
}

/** Per-entry signals gathered from the catalog. */
export type EntrySignals = {
  /** Anime ids the title lookup matched directly. */
  matched: Set<number>
  /** Recognised characters per anime id. */
  characters: Map<number, number>
  /** Nearest-hash bonus per anime id. */
  hashBonus: Map<number, number>
}

/**
 * Scores every entry of every component. Each component's entries are sorted
 * best first (score, popularity, id) and the components best first.
 */
export function rankComponents(
  components: number[][],
  known: Map<number, AnimeDB>,
  id: LlmIdentification,
  signals: EntrySignals
): ScoredEntry[][] {
  const year = YEAR.exec(id.seasonOrYear ?? '')
  const season = SEASON.exec(id.seasonOrYear ?? '')
  return components
    .map((ids) => ids.flatMap((m) => known.get(m) ?? []))
    .filter((rows) => rows.length > 0)
    .map((rows) => {
      const order = tvOrder(rows)
      return rows
        .map((row) => ({
          row,
          hashBonus: signals.hashBonus.get(row.malId) ?? 0,
          score: scoreEntry(
            row,
            {
              seasonNumber: id.seasonNumber ?? null,
              part: id.part ?? null,
              entryType: id.entryType ?? null,
              year: year ? Number(year[0]) : null,
              season: season ? (season[1] as string) : null,
              characters: signals.characters.get(row.malId) ?? 0,
              titleMatched: signals.matched.has(row.malId),
              hashBonus: signals.hashBonus.get(row.malId) ?? 0,
            },
            order.get(row.malId)
          ),
        }))
        .sort(
          (a, b) =>
            b.score - a.score ||
            (b.row.members ?? 0) - (a.row.members ?? 0) ||
            a.row.malId - b.row.malId
        )
    })
    .sort((a, b) => (b[0]?.score ?? 0) - (a[0]?.score ?? 0))
}
