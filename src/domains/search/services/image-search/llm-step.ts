/**
 * Vision LLM cascade step (S12, S23): sends a small copy of the image, resolves
 * the open identification against the catalog (native title exact first, then
 * romaji and English, then fuzzy) and lets the year break franchise ties.
 *
 * @module domains/search/services/image-search/llm-step
 */

import type { AnimeDB } from '@anime/types'
import type { ImageSearchCandidateGroup } from '@search/schemas/image-search-schema'
import type { AnimeSearchCard } from '@search/types'
import { resolveEntries } from './entry-resolve'
import { groundedOverlay, queryHashPairs } from './grounded-overlay'
import { type LayerEnv, settle } from './layers'
import { downscaleForLlm } from './normalize-image'
import { toLlmHint } from './result-meta'
import type { LlmIdentification } from './vision-llm'

const YEAR_PATTERN = /\b(?:19|20)\d{2}\b/

/** 4-digit year inside `season_or_year`, if any. */
export function extractYear(seasonOrYear: string | null): number | null {
  const match = seasonOrYear ? YEAR_PATTERN.exec(seasonOrYear) : null
  return match ? Number(match[0]) : null
}

/** Moves rows whose `year` equals `year` first (stable). */
export function rankByYear(rows: AnimeDB[], year: number | null): AnimeDB[] {
  if (year === null || rows.length < 2) return rows
  const hit = (row: AnimeDB) => (row.year === year ? 0 : 1)
  return [...rows].sort((a, b) => hit(a) - hit(b))
}

/** Resolves an identification to catalog rows, most specific title first. */
export async function resolveIdentification(
  findByTitles: (titles: string[]) => Promise<AnimeDB[]>,
  id: LlmIdentification
): Promise<AnimeDB[]> {
  const latin = [id.titleRomaji, id.titleEnglish].filter(
    (title): title is string => Boolean(title)
  )
  const groups = [id.titleNative ? [id.titleNative] : [], latin]
  for (const titles of groups) {
    if (titles.length === 0) continue
    const rows = await findByTitles(titles)
    if (rows.length > 0) return rankByYear(rows, extractYear(id.seasonOrYear))
  }
  return []
}

/** Hydrated cards of `rows` as franchise groups (`franchise` = most popular). */
export function toGroups(
  groups: AnimeDB[][],
  cards: AnimeSearchCard[]
): ImageSearchCandidateGroup[] {
  const cardOf = new Map(cards.map((c) => [c.malId, c]))
  return groups.flatMap((rows) => {
    const results = rows.flatMap((r) => cardOf.get(r.malId) ?? [])
    const [first] = rows
    if (!first) return []
    const top = rows.reduce(
      (a, b) => ((b.members ?? 0) > (a.members ?? 0) ? b : a),
      first
    )
    const franchise = cardOf.get(top.malId)?.title ?? top.title ?? ''
    return results.length > 0 ? [{ franchise, results }] : []
  })
}

/**
 * Vision LLM step, sent a small (512 px) copy of the image. The title matches
 * are widened to their franchise and scored with the model's cues (S23): one
 * confident entry, or the grouped candidate list and no auto-learning.
 * Resolves `false` when the layer is skipped: every provider over quota or
 * cooling down, or an image that cannot be re-encoded.
 */
export async function visionLlmStep(
  env: LayerEnv,
  signal: AbortSignal
): Promise<boolean> {
  const { state, providers } = env
  state.layersTried.push('vision_llm')
  const small = await downscaleForLlm(env.input)
  if (!small) {
    state.clean = false
    return false
  }
  const res = await settle(env, () =>
    providers.searchWithVisionLlm(small, {
      signal,
      budgetMs: env.deadline.remaining(),
    })
  )
  if (signal.aborted) return true
  // A spent quota is transient: the answer is not cached.
  if (!res || res.error || res.exhausted) state.clean = false
  if (!res) return true
  if (res.exhausted) return false
  state.llmHint = toLlmHint(res)
  if (!res.configured || !res.identification) return true
  const identification = res.identification
  const resolved = await settle(env, async () => {
    const rows = await resolveIdentification(
      providers.findByTitles,
      identification
    )
    if (rows.length === 0) return { found: null }
    const entries = await resolveEntries(
      rows,
      identification,
      res.confident,
      providers.entries,
      queryHashPairs(env.hashes)
    )
    const cards = await providers.hydrate(entries.groups.flat())
    return { found: { entries, cards } }
  })
  if (signal.aborted) return true
  if (!resolved) {
    state.clean = false
    return true
  }
  const { found } = resolved
  if (!found) return true
  const grounded = await groundedOverlay(
    env,
    found.entries,
    small,
    signal,
    res.confident
  )
  if (signal.aborted) return true
  if (grounded.degraded) state.clean = false
  state.coverMatch = grounded.coverMatch
  const groups = toGroups(grounded.resolution.groups, found.cards)
  if (!grounded.resolution.confident) {
    state.llmGroups = groups
    state.llmProbableId = grounded.resolution.probableId ?? null
  }
  state.candidates.push({
    layer: 'vision_llm',
    confident: grounded.resolution.confident,
    results: groups.flatMap((g) => g.results),
  })
  return true
}
