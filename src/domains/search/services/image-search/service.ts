/**
 * Image search orchestrator (S6-S8, S13, S14): hash layer 0 on the raw image,
 * then one normalization, cached results, the budgeted cascade (see
 * `cascade.ts`) merged by catalog `mal_id`, and the learned write-back.
 *
 * @module domains/search/services/image-search/service
 */

import { env as appEnv } from '@config/env'
import type { AnimeDB } from '@anime/types'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import { imageSearchRepository } from '@search/repositories/image-search'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { searchAnimeTrace } from './animetrace'
import { createCascadeState, orderCandidates, runCascade } from './cascade'
import {
  type CascadeOptionOverrides,
  resolveCascadeOptions,
} from './cascade-options'
import { createDeadline, IMAGE_SEARCH_BUDGET_MS } from './deadline'
import { HASH_MODES } from './hash-config'
import { attachFeedbackToken } from './feedback'
import {
  defaultHashDeps,
  type HashContext,
  type HashDeps,
  hashStep,
} from './hash-step'
import {
  defaultGroundedProviders,
  type GroundedProviders,
} from './grounded-providers'
import { attachFranchise } from './franchise-attach'
import { hydrateAnimeCards } from './hydrate'
import type { LayerEnv } from './layers'
import { type LearnedMemoryDeps, writeBackLearned } from './learned-memory'
import { mergeLayerResults } from './merge'
import { normalizeImageInput } from './normalize-image'
import { buildCascadeResult } from './result-build'
import { defaultSceneProviders, type SceneProviders } from './scene-step'
import {
  buildImageSearchCacheKey,
  type ImageSearchCacheDeps,
  readCachedResult,
  writeCachedResult,
} from './result-cache'
import { defaultEntryProviders, type EntryProviders } from './entry-providers'
import { searchTraceMoe } from './trace-moe'
import type { ImageInput, ImageSearchMode } from './types'
import { searchWithVisionLlm } from './vision-llm'

/** Optional dependency overrides for {@link imageSearchService.searchByImage}. */
export type ImageSearchDeps = ImageSearchCacheDeps &
  CascadeOptionOverrides & {
    searchTraceMoe?: typeof searchTraceMoe
    searchAnimeTrace?: typeof searchAnimeTrace
    searchWithVisionLlm?: typeof searchWithVisionLlm
    findByAnilistIds?: typeof imageSearchRepository.findByAnilistIds
    findByTitles?: typeof imageSearchRepository.findByTitles
    hydrate?: (rows: AnimeDB[]) => Promise<AnimeSearchCard[]>
    /** Overrides `IMAGE_SEARCH_BUDGET_MS` (env). */
    budgetMs?: number
    /** Overrides the LLM entry resolution lookups (S23). */
    entries?: Partial<EntryProviders>
    /** Overrides the grounded disambiguation collaborators (S24). */
    grounded?: Partial<GroundedProviders>
    /** Overrides the scene layer collaborators (S21). */
    scene?: Partial<SceneProviders>
    /** Overrides the layer 0 (hash) collaborators. */
    hash?: Partial<HashDeps>
    /** Overrides the learned write-back collaborators. */
    learned?: LearnedMemoryDeps
  }

/**
 * Cascade orchestrator service for reverse anime image search.
 */
export const imageSearchService = {
  /**
   * Searches by image within one {@link IMAGE_SEARCH_BUDGET_MS} budget and
   * returns the best result gathered so far when it runs out (never throws on
   * provider failure). Results are cached (24 h with matches, 10 min without)
   * only when every called layer completed normally within the budget.
   * Responses to uploaded bytes carry a `feedbackToken`.
   */
  async searchByImage(
    rawInput: ImageInput & { mode?: ImageSearchMode },
    deps?: ImageSearchDeps
  ): Promise<ImageSearchResult> {
    const ctx: HashContext = {}
    const result = await imageSearchService.runSearch(rawInput, deps, ctx)
    return attachFeedbackToken(result, rawInput, ctx, deps)
  },

  /** The search itself; `ctx` receives the query hashes it computes. */
  async runSearch(
    rawInput: ImageInput & { mode?: ImageSearchMode },
    deps: ImageSearchDeps | undefined,
    ctx: HashContext
  ): Promise<ImageSearchResult> {
    const mode: ImageSearchMode = rawInput.mode ?? 'auto'
    const providers = {
      searchTraceMoe: deps?.searchTraceMoe ?? searchTraceMoe,
      searchAnimeTrace: deps?.searchAnimeTrace ?? searchAnimeTrace,
      searchWithVisionLlm: deps?.searchWithVisionLlm ?? searchWithVisionLlm,
      findByAnilistIds:
        deps?.findByAnilistIds ?? imageSearchRepository.findByAnilistIds,
      findByTitles: deps?.findByTitles ?? imageSearchRepository.findByTitles,
      hydrate: deps?.hydrate ?? hydrateAnimeCards,
      scene: { ...defaultSceneProviders(), ...deps?.scene },
      entries: { ...defaultEntryProviders(), ...deps?.entries },
      grounded: { ...defaultGroundedProviders(), ...deps?.grounded },
    }
    const deadline = createDeadline(
      deps?.budgetMs ?? appEnv.IMAGE_SEARCH_BUDGET_MS ?? IMAGE_SEARCH_BUDGET_MS
    )
    try {
      // Layer 0 (S13) hashes the RAW bytes, before normalization and before
      // the result cache: a hash hit is a cheap DB lookup and is never cached.
      if ((HASH_MODES as readonly string[]).includes(mode)) {
        const hashed = await hashStep(
          rawInput,
          { ...defaultHashDeps(providers.hydrate), ...deps?.hash },
          deadline,
          ctx
        )
        if (hashed) return hashed
      }
      const input = await normalizeImageInput(rawInput)
      const cacheKey = buildImageSearchCacheKey(mode, input)
      const cached = await readCachedResult(cacheKey, deps)
      if (cached) return cached

      const state = createCascadeState()
      const hashes = ctx.hashes
      const env: LayerEnv = { input, deadline, providers, state, hashes }
      await runCascade(env, resolveCascadeOptions(mode, deps))

      const merged = mergeLayerResults(orderCandidates(state.candidates))
      const result = await attachFranchise(
        buildCascadeResult(state, merged),
        state,
        merged,
        {
          franchiseComponents: providers.entries.franchiseComponents,
          findAnimeByMalIds: providers.entries.findAnimeByMalIds,
          hydrate: providers.hydrate,
        }
      )
      if (state.clean && !deadline.expired()) {
        await writeCachedResult(cacheKey, result, deps)
      }
      void writeBackLearned(result, rawInput, ctx, deps?.learned)
      return result
    } finally {
      deadline.dispose()
    }
  },
}
