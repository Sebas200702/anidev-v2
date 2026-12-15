/**
 * Vision LLM cascade step (S12): sends a small copy of the image, resolves
 * the open identification against the catalog (native title exact first, then
 * romaji and English, then fuzzy) and lets the year break franchise ties.
 *
 * @module domains/search/services/image-search/llm-step
 */

import type { AnimeDB } from '@anime/types'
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

/** Vision LLM step, sent a small (512 px) copy of the image. */
export async function visionLlmStep(
  env: LayerEnv,
  signal: AbortSignal
): Promise<void> {
  const { state, providers } = env
  state.layersTried.push('vision_llm')
  const small = await downscaleForLlm(env.input)
  const res = await settle(env, () =>
    providers.searchWithVisionLlm(small, { signal })
  )
  if (signal.aborted) return
  if (!res || res.error) state.clean = false
  if (!res) return
  state.llmHint = toLlmHint(res)
  if (!res.configured || !res.identification) return
  const identification = res.identification
  const results = await settle(env, async () =>
    providers.hydrate(
      await resolveIdentification(providers.findByTitles, identification)
    )
  )
  if (signal.aborted) return
  if (!results) {
    state.clean = false
    return
  }
  state.candidates.push({
    layer: 'vision_llm',
    confident: res.confident,
    results,
  })
}
