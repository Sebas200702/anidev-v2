/**
 * Image search orchestrator (S6-S8, S13, S14): hash layer 0 on the raw image,
 * then one normalization, cached results, the budgeted cascade (see
 * `cascade.ts`) merged by catalog `mal_id`, and the learned write-back.
 *
 * @module domains/search/services/image-search/service
 */

import { env as appEnv } from '@config/env'
import { imageSearchRepository } from '@search/repositories/image-search'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { searchAnimeTrace } from './animetrace'
import { createCascadeState, orderCandidates, runCascade } from './cascade'
import { resolveCascadeOptions } from './cascade-options'
import { createDeadline, IMAGE_SEARCH_BUDGET_MS } from './deadline'
import { HASH_MODES } from './hash-config'
import { attachFeedbackToken } from './feedback'
import { defaultHashDeps, type HashContext, hashStep } from './hash-step'
import { defaultGroundedProviders } from './grounded-providers'
import { attachFranchise } from './franchise-attach'
import { hydrateAnimeCards } from './hydrate'
import type { LayerEnv } from './layers'
import { writeBackLearned } from './learned-memory'
import { mergeLayerResults } from './merge'
import { normalizeImageInput } from './normalize-image'
import { buildCascadeResult } from './result-build'
import { defaultSceneProviders } from './scene-step'
import {
  buildImageSearchCacheKey,
  readCachedResult,
  writeCachedResult,
} from './result-cache'
import { defaultEntryProviders } from './entry-providers'
import { searchTraceMoe } from './trace-moe'
import type { ImageSearchDeps } from './service-types'
import type { ImageInput, ImageSearchMode } from './types'
import { searchWithVisionLlm } from './vision-llm'

export type { ImageSearchDeps } from './service-types'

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
