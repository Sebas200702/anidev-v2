/**
 * Catalog-grounded disambiguation (S24): when the open LLM answer resolved to
 * a franchise with several entries and no winner, a second call shows the
 * model the query image, a catalog image and the metadata of each entry. It
 * runs inside the remaining S8 budget; any failure keeps the grouped answer.
 *
 * @module domains/search/services/image-search/grounded-step
 */

import { logger } from '@utils/logger-util'
import { type Deadline, within } from './deadline'
import type { EntryResolution, ScoredEntry } from './entry-resolve'
import { combineGrounded } from './grounded-combine'
import type { GroundedProviders } from './grounded-providers'
import {
  GROUNDED_MAX_ENTRIES,
  type GroundedEntry,
  type Thumbnail,
} from './grounded-types'

/** Remaining budget below which the grounded call is skipped. */
export const GROUNDED_MIN_REMAINING_MS = 2_000

/** Own timeout cap of the grounded call (the budget can cut it earlier). */
export const GROUNDED_TIMEOUT_MS = 4_000

/** Time allowed to fetch the catalog thumbnails. */
export const GROUNDED_THUMB_TIMEOUT_MS = 1_200

const PREFERRED_TYPES = new Set(['tv', 'movie'])
const preferred = (e: ScoredEntry) =>
  PREFERRED_TYPES.has(e.row.type?.trim().toLowerCase() ?? '') ? 0 : 1

/**
 * Up to {@link GROUNDED_MAX_ENTRIES} entries: those with a visual first when
 * at least two have one, TV seasons and movies before the rest, then by score.
 */
export function pickGroundedEntries(
  topGroup: ScoredEntry[],
  hasVisual: (malId: number) => boolean
): ScoredEntry[] {
  const withVisual = topGroup.filter((e) => hasVisual(e.row.malId))
  const pool = withVisual.length >= 2 ? withVisual : topGroup
  return [...pool]
    .sort(
      (a, b) =>
        preferred(a) - preferred(b) ||
        b.score - a.score ||
        (b.row.members ?? 0) - (a.row.members ?? 0) ||
        a.row.malId - b.row.malId
    )
    .slice(0, GROUNDED_MAX_ENTRIES)
}

/** `true` when the resolution is ambiguous enough to justify the call. */
export const needsGrounding = (r: EntryResolution): boolean =>
  !r.confident && r.topGroup.length >= 2

/** Combined resolution; `degraded` when the call was needed but failed. */
export type GroundedOutcome = {
  resolution: EntryResolution
  degraded: boolean
  /** The model confirmed its answer against our cover of that entry. */
  coverMatch?: boolean
}

/**
 * Runs the grounded call for `resolution` and returns the combined
 * resolution (unchanged when skipped or failed).
 */
export async function groundedStep(
  resolution: EntryResolution,
  query: Thumbnail,
  providers: GroundedProviders,
  deadline: Pick<Deadline, 'remaining' | 'expired'>,
  signal: AbortSignal
): Promise<GroundedOutcome> {
  const keep = { resolution, degraded: true }
  if (!needsGrounding(resolution)) return { resolution, degraded: false }
  if (signal.aborted || deadline.remaining() < GROUNDED_MIN_REMAINING_MS) {
    return keep
  }
  const startedAt = Date.now()
  try {
    const ids = resolution.topGroup.map((e) => e.row.malId)
    const [visuals, names] = await Promise.all([
      providers.pickVisuals(ids).catch(() => new Map()),
      providers.mainCharacters(ids).catch(() => new Map<number, string[]>()),
    ])
    const picked = pickGroundedEntries(resolution.topGroup, (id) =>
      visuals.has(id)
    )
    const images = await within(
      GROUNDED_THUMB_TIMEOUT_MS,
      Promise.all(
        picked.map((e) => {
          const visual = visuals.get(e.row.malId)
          return visual
            ? providers.thumbnail(visual.src, signal).catch(() => null)
            : Promise.resolve(null)
        })
      )
    )
    const entries: GroundedEntry[] = picked.map((e, i) => ({
      row: e.row,
      label: String.fromCharCode(65 + i),
      characters: names.get(e.row.malId) ?? [],
      image: images?.[i] ?? null,
    }))
    const left = deadline.remaining()
    if (signal.aborted || left < GROUNDED_MIN_REMAINING_MS / 2) return keep
    const answer = await providers.ask(query, entries, {
      timeoutMs: Math.min(GROUNDED_TIMEOUT_MS, left),
      signal,
    })
    if (!answer) return keep
    logger.info(
      {
        entries: entries.length,
        images: entries.filter((e) => e.image).length,
        promptTokens: answer.promptTokens,
        completionTokens: answer.completionTokens,
        ms: Date.now() - startedAt,
        chosen: answer.verdict?.malId ?? null,
        confidence: answer.verdict?.confidence ?? null,
        error: answer.error,
      },
      'Grounded LLM disambiguation'
    )
    const combined = combineGrounded(
      resolution,
      answer.verdict,
      entries.map((e) => e.row.malId)
    )
    const chosen = answer.verdict?.malId
    return {
      resolution: combined,
      degraded: answer.verdict === null,
      coverMatch:
        combined.confident &&
        entries.some((e) => e.image && e.row.malId === chosen),
    }
  } catch (err) {
    logger.warn({ err }, 'Grounded disambiguation failed; keeping groups')
    return keep
  }
}
