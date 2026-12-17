/**
 * Entry resolution of a Vision LLM identification (S23): finds every entry
 * of the matched franchise (the S19 walk), scores them with the LLM's cues
 * and decides between one confident entry and the grouped candidate list.
 *
 * @module domains/search/services/image-search/entry-resolve
 */

import type { AnimeDB } from '@anime/types'
import { logger } from '@utils/logger-util'
import { ENTRY_SCORE_MARGIN, scoreEntry, tvOrder } from './entry-score'
import type { LlmIdentification } from './vision-llm'

const YEAR = /\b(?:19|20)\d{2}\b/
const SEASON = /\b(winter|spring|summer|fall|autumn)\b/i

/** Most franchises / entries per franchise returned as candidates. */
export const MAX_GROUPS = 4
export const MAX_ENTRIES_PER_GROUP = 10

/** Catalog lookups the resolution needs (injectable). */
export type EntryProviders = {
  /** Franchise components of the given ids, walk included (S19). */
  franchiseComponents: (ids: number[]) => Promise<number[][]>
  findAnimeByMalIds: (ids: number[]) => Promise<AnimeDB[]>
  /** Distinct recognised characters per anime id. */
  countCharacterMatches: (
    ids: number[],
    names: string[]
  ) => Promise<Map<number, number>>
}

/** Franchise groups of entries (best group and entry first). */
export type EntryResolution = {
  /** One entry beat the runner-up with exact-entry certainty. */
  confident: boolean
  groups: AnimeDB[][]
}

async function attempt<T>(run: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await run()
  } catch (err) {
    logger.warn({ err }, 'Entry resolution lookup failed; degrading')
    return fallback
  }
}

/**
 * Resolves the title matches of an identification to franchise groups.
 * A single entry is confident only when the LLM is confident and either it
 * is the only entry or the model said `exact_entry` and the best score leads
 * the runner-up by {@link ENTRY_SCORE_MARGIN}. Lookup failures degrade to the
 * title rows as one group.
 */
export async function resolveEntries(
  titleRows: AnimeDB[],
  id: LlmIdentification,
  llmConfident: boolean,
  providers: EntryProviders
): Promise<EntryResolution> {
  const seeds = titleRows.map((r) => r.malId)
  const walked = await attempt(() => providers.franchiseComponents(seeds), [])
  const components = walked.length > 0 ? walked : [seeds]
  const known = new Map(titleRows.map((r) => [r.malId, r]))
  const missing = [...new Set(components.flat())].filter((m) => !known.has(m))
  if (missing.length > 0) {
    const found = await attempt(() => providers.findAnimeByMalIds(missing), [])
    for (const r of found) known.set(r.malId, r)
  }
  const matched = new Set(seeds)
  const allIds = [...known.keys()]
  const names = id.characters ?? []
  const hits =
    names.length > 0 && allIds.length > 1
      ? await attempt(
          () => providers.countCharacterMatches(allIds, names),
          new Map<number, number>()
        )
      : new Map<number, number>()
  const year = YEAR.exec(id.seasonOrYear ?? '')
  const season = SEASON.exec(id.seasonOrYear ?? '')
  const scored = components
    .map((ids) => ids.flatMap((m) => known.get(m) ?? []))
    .filter((rows) => rows.length > 0)
    .map((rows) => {
      const order = tvOrder(rows)
      return rows
        .map((row) => ({
          row,
          score: scoreEntry(
            row,
            {
              seasonNumber: id.seasonNumber ?? null,
              part: id.part ?? null,
              entryType: id.entryType ?? null,
              year: year ? Number(year[0]) : null,
              season: season ? (season[1] as string) : null,
              characters: hits.get(row.malId) ?? 0,
              titleMatched: matched.has(row.malId),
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
  const pool = scored.flat().sort((a, b) => b.score - a.score)
  const lead = (pool[0]?.score ?? 0) - (pool[1]?.score ?? 0)
  const confident =
    llmConfident &&
    pool.length > 0 &&
    (pool.length === 1 ||
      (id.entryCertainty === 'exact_entry' && lead >= ENTRY_SCORE_MARGIN))
  return {
    confident,
    groups: scored
      .slice(0, MAX_GROUPS)
      .map((g) => g.slice(0, MAX_ENTRIES_PER_GROUP).map((e) => e.row)),
  }
}
