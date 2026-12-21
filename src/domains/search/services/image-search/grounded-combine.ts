/**
 * Combines the grounded verdict with the entry score (S24).
 *
 * - The verdict counts only when it names one of the offered entries with a
 *   confidence of at least {@link GROUNDED_CONFIDENCE_THRESHOLD}.
 * - It agrees with the score (the chosen entry is the best scored): one
 *   confident answer only when the catalog images back it, i.e. its
 *   nearest-hash bonus beats every other entry's by at least
 *   {@link GROUNDED_AGREE_MIN_HASH_LEAD}. The other cues (season, year, type)
 *   come from the same model's memory and the grounded model tends to repeat
 *   its default entry (live finding, S24), so an agreement without that
 *   evidence stays grouped, best first.
 * - It disagrees: it overrides the score only with a confidence of at least
 *   {@link GROUNDED_OVERRIDE_CONFIDENCE} and when the chosen entry scores
 *   within {@link ENTRY_SCORE_MARGIN} of the best one (strong cues against it
 *   keep the grouped list).
 * - Anything else keeps the answer unchanged (grouped, same order); a choice
 *   below the threshold is ignored. A strong but rejected choice still moves
 *   its entry first in the grouped list.
 *
 * The probable entry (S25) is set only on independent evidence: a strong
 * grounded choice that is not the top scored entry (the model's default), or
 * the entry the nearest-hash cue separates from the rest.
 *
 * @module domains/search/services/image-search/grounded-combine
 */

import type { AnimeDB } from '@anime/types'
import { hashSeparated } from './entry-hash-cue'
import type { EntryResolution } from './entry-resolve'
import { ENTRY_SCORE_MARGIN } from './entry-score'
import type { GroundedVerdict } from './grounded-types'

/** Confidence needed for the grounded choice to count. */
export const GROUNDED_CONFIDENCE_THRESHOLD = 0.7

/** Hash-bonus lead of the chosen entry that makes an agreeing verdict confident. */
export const GROUNDED_AGREE_MIN_HASH_LEAD = 1

/** Confidence needed to override the best scored entry. */
export const GROUNDED_OVERRIDE_CONFIDENCE = 0.85

const moveFirst = (groups: AnimeDB[][], malId: number): AnimeDB[][] => {
  const at = groups.findIndex((g) => g.some((r) => r.malId === malId))
  if (at < 0) return groups
  const group = groups[at] as AnimeDB[]
  const chosen = group.filter((r) => r.malId === malId)
  const rest = group.filter((r) => r.malId !== malId)
  return [[...chosen, ...rest], ...groups.slice(0, at), ...groups.slice(at + 1)]
}

/**
 * Applies `verdict` (offered = the `mal_id`s the model could pick) to the
 * resolution; returns it unchanged without a usable verdict.
 */
export function combineGrounded(
  resolution: EntryResolution,
  verdict: GroundedVerdict | null,
  offered: number[]
): EntryResolution {
  const chosen = verdict?.malId
  if (!verdict || chosen === null || chosen === undefined) return resolution
  if (!offered.includes(chosen)) return resolution
  const strong = verdict.confidence >= GROUNDED_CONFIDENCE_THRESHOLD
  if (!strong) return resolution
  const groups = moveFirst(resolution.groups, chosen)
  const best = resolution.ranked[0]
  const own = resolution.ranked.find((e) => e.row.malId === chosen)
  const isBest = best?.row.malId === chosen
  const rivals = resolution.ranked.filter((e) => e.row.malId !== chosen)
  const rivalBonus = Math.max(0, ...rivals.map((e) => e.hashBonus ?? 0))
  const agrees =
    isBest && (best.hashBonus ?? 0) - rivalBonus >= GROUNDED_AGREE_MIN_HASH_LEAD
  const overrides =
    !isBest &&
    verdict.confidence >= GROUNDED_OVERRIDE_CONFIDENCE &&
    own !== undefined &&
    best !== undefined &&
    best.score - own.score < ENTRY_SCORE_MARGIN
  const probableId = isBest ? hashSeparated(resolution.ranked) : chosen
  return { ...resolution, groups, confident: agrees || overrides, probableId }
}
