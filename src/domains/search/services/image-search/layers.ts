/**
 * One step per cascade layer. Each step records its candidates in the shared
 * {@link CascadeState}, ignores late results once its signal is aborted and
 * marks the state unclean on provider failure (so nothing transient is cached).
 *
 * @module domains/search/services/image-search/layers
 */

import type { AnimeDB } from '@anime/types'
import type { QueryHashes } from '@lib/image-hash'
import type { imageSearchRepository } from '@search/repositories/image-search'
import type {
  ImageSearchCandidateGroup,
  ImageSearchResult,
  ImageSearchSceneMeta,
  ImageSearchTraceMoeMeta,
} from '@search/schemas/image-search-schema'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import type { searchAnimeTrace } from './animetrace'
import type { Deadline } from './deadline'
import type { EntryProviders } from './entry-resolve'
import type { GroundedProviders } from './grounded-providers'
import type { LayerCandidates } from './merge'
import type { NormalizedImage } from './normalize-image'
import { toTraceMoeMeta } from './result-meta'
import type { SceneProviders } from './scene-step'
import { type searchTraceMoe, TRACE_MOE_MIN_SIMILARITY } from './trace-moe'
import type { searchWithVisionLlm } from './vision-llm'

/** Provider and catalog functions used by the cascade. */
export type CascadeProviders = {
  searchTraceMoe: typeof searchTraceMoe
  searchAnimeTrace: typeof searchAnimeTrace
  searchWithVisionLlm: typeof searchWithVisionLlm
  findByAnilistIds: typeof imageSearchRepository.findByAnilistIds
  findByTitles: typeof imageSearchRepository.findByTitles
  hydrate: (rows: AnimeDB[]) => Promise<AnimeSearchCard[]>
  /** Scene layer collaborators (S21). */
  scene: SceneProviders
  /** Franchise / character lookups of the LLM entry resolution (S23). */
  entries: EntryProviders
  /** Catalog-grounded disambiguation collaborators (S24); off when absent. */
  grounded?: GroundedProviders
}

/** Mutable outcome of one cascade run. */
export type CascadeState = {
  layersTried: ImageSearchResult['layersTried']
  candidates: LayerCandidates[]
  traceMoeMeta: ImageSearchTraceMoeMeta | null
  /** Moment of the best scene-index match (S21). */
  sceneMeta: ImageSearchSceneMeta | null
  detections: ImageSearchResult['detections']
  llmHint: ImageSearchResult['llmHint']
  /**
   * Franchise groups of a not-confident Vision LLM answer (S23); the answer
   * is then the grouped candidate list.
   */
  llmGroups?: ImageSearchCandidateGroup[] | null
  /** Best-scored entry of that answer: the probable entry (S25). */
  llmProbableId?: number | null
  /** `false` once a called layer failed (not cacheable). */
  clean: boolean
}

/** Shared inputs of every layer step. */
export type LayerEnv = {
  input: NormalizedImage
  deadline: Deadline
  providers: CascadeProviders
  state: CascadeState
  /** Query hashes the hash layer computed (S24 nearest-hash cue). */
  hashes?: QueryHashes
}

/** Runs `run` bounded by the deadline; failures and expiry become `null`. */
export async function settle<T>(
  env: LayerEnv,
  run: () => Promise<T>
): Promise<T | null> {
  try {
    return (await env.deadline.race(run())) ?? null
  } catch {
    return null
  }
}

/** `trace.moe` step; resolves `true` on a confident catalog match. */
export async function traceMoeStep(
  env: LayerEnv,
  signal: AbortSignal
): Promise<boolean> {
  const { state, providers } = env
  state.layersTried.push('trace_moe')
  const res = await settle(env, () =>
    providers.searchTraceMoe(env.input, { signal })
  )
  if (signal.aborted) return false
  if (!res || res.error) state.clean = false
  if (!res) return false
  const plausible = res.hits.filter(
    (hit) => hit.similarity >= TRACE_MOE_MIN_SIMILARITY
  )
  state.traceMoeMeta = toTraceMoeMeta(res.topHit)
  if (plausible.length === 0) return false
  const ids = [...new Set(plausible.map((hit) => hit.anilistId))]
  const results = await settle(env, async () =>
    providers.hydrate(await providers.findByAnilistIds(ids))
  )
  if (signal.aborted) return false
  if (!results) {
    state.clean = false
    return false
  }
  state.candidates.push({
    layer: 'trace_moe',
    confident: res.confident,
    results,
  })
  return res.confident && results.length > 0
}

/** `AnimeTrace` step. */
export async function animeTraceStep(
  env: LayerEnv,
  signal: AbortSignal
): Promise<void> {
  const { state, providers } = env
  state.layersTried.push('animetrace')
  const res = await settle(env, () =>
    providers.searchAnimeTrace(env.input, { signal })
  )
  if (signal.aborted) return
  if (!res || res.error) state.clean = false
  if (!res) return
  state.detections = res.detections
  if (res.workTitles.length === 0) return
  const results = await settle(env, async () =>
    providers.hydrate(await providers.findByTitles(res.workTitles))
  )
  if (signal.aborted) return
  if (!results) {
    state.clean = false
    return
  }
  state.candidates.push({
    layer: 'animetrace',
    confident: res.confident,
    results,
  })
}
