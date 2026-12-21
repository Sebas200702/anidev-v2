/**
 * Entry resolution of a Vision LLM identification (S23): finds every entry
 * of the matched franchise (the S19 walk), scores them with the LLM's cues
 * and decides between one confident entry and the grouped candidate list.
 *
 * @module domains/search/services/image-search/entry-resolve
 */

import type { AnimeDB } from '@anime/types'
import type {
  NearestPerAnimeRow,
  QueryHashPair,
} from '@search/repositories/image-hash'
import { logger } from '@utils/logger-util'
import { hashCueBonuses, hashSeparated } from './entry-hash-cue'
import { rankComponents, type ScoredEntry } from './entry-rank'
import { ENTRY_SCORE_MARGIN } from './entry-score'

export type { ScoredEntry } from './entry-rank'
import type { LlmIdentification } from './vision-llm'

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
  /** Nearest catalog image per anime to the query hashes (S24). */
  nearestHashes?: (
    ids: number[],
    pairs: QueryHashPair[]
  ) => Promise<NearestPerAnimeRow[]>
}

/** Franchise groups of entries (best group and entry first). */
export type EntryResolution = {
  /** One entry beat the runner-up with exact-entry certainty. */
  confident: boolean
  groups: AnimeDB[][]
  /** Every entry of every group with its score, best first (S24). */
  ranked: ScoredEntry[]
  /** Entries of the best group with their scores, best first (S24). */
  topGroup: ScoredEntry[]
  /**
   * Entry an independent signal singles out (S25): the nearest-hash cue, or a
   * grounded choice that is not the top entry. Unset when none does.
   */
  probableId?: number | null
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
  providers: EntryProviders,
  queryHashes: QueryHashPair[] = []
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
  const nearest = providers.nearestHashes
  const bonus =
    nearest && queryHashes.length > 0 && allIds.length > 1
      ? hashCueBonuses(await attempt(() => nearest(allIds, queryHashes), []))
      : new Map<number, number>()
  const scored = rankComponents(components, known, id, {
    matched,
    characters: hits,
    hashBonus: bonus,
  })
  const pool = scored.flat().sort((a, b) => b.score - a.score)
  const lead = (pool[0]?.score ?? 0) - (pool[1]?.score ?? 0)
  const confident =
    llmConfident &&
    pool.length > 0 &&
    (pool.length === 1 ||
      (id.entryCertainty === 'exact_entry' && lead >= ENTRY_SCORE_MARGIN))
  return {
    confident,
    ranked: pool,
    probableId: hashSeparated(pool),
    topGroup: scored[0] ?? [],
    groups: scored
      .slice(0, MAX_GROUPS)
      .map((g) => g.slice(0, MAX_ENTRIES_PER_GROUP).map((e) => e.row)),
  }
}
