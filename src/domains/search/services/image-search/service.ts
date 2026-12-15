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
import {
  createCascadeState,
  HEDGE_DELAY_MS,
  orderCandidates,
  runCascade,
} from './cascade'
import { createDeadline, IMAGE_SEARCH_BUDGET_MS } from './deadline'
import { HASH_MODES } from './hash-config'
import { attachFeedbackToken } from './feedback'
import {
  defaultHashDeps,
  type HashContext,
  type HashDeps,
  hashStep,
} from './hash-step'
import { hydrateAnimeCards } from './hydrate'
import type { LayerEnv } from './layers'
import { type LearnedMemoryDeps, writeBackLearned } from './learned-memory'
import { mergeLayerResults } from './merge'
import { normalizeImageInput } from './normalize-image'
import {
  buildImageSearchCacheKey,
  type ImageSearchCacheDeps,
  readCachedResult,
  writeCachedResult,
} from './result-cache'
import { searchTraceMoe } from './trace-moe'
import type { ImageInput, ImageSearchMode } from './types'
import { searchWithVisionLlm } from './vision-llm'

/** Optional dependency overrides for {@link imageSearchService.searchByImage}. */
export type ImageSearchDeps = ImageSearchCacheDeps & {
  searchTraceMoe?: typeof searchTraceMoe
  searchAnimeTrace?: typeof searchAnimeTrace
  searchWithVisionLlm?: typeof searchWithVisionLlm
  findByAnilistIds?: typeof imageSearchRepository.findByAnilistIds
  findByTitles?: typeof imageSearchRepository.findByTitles
  hydrate?: (rows: AnimeDB[]) => Promise<AnimeSearchCard[]>
  /** Overrides `IMAGE_SEARCH_BUDGET_MS` (env, default {@link IMAGE_SEARCH_BUDGET_MS}). */
  budgetMs?: number
  /** Overrides {@link HEDGE_DELAY_MS}. */
  hedgeDelayMs?: number
  /** Overrides the `IMAGE_SEARCH_LLM_API_KEY` check. */
  llmConfigured?: boolean
  /** Overrides `IMAGE_SEARCH_ANIMETRACE_ENABLED`. */
  animeTraceEnabled?: boolean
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
      const env: LayerEnv = { input, deadline, providers, state }
      await runCascade(env, {
        mode,
        hedgeDelayMs: deps?.hedgeDelayMs ?? HEDGE_DELAY_MS,
        llmConfigured:
          deps?.llmConfigured ?? Boolean(appEnv.IMAGE_SEARCH_LLM_API_KEY),
        animeTraceEnabled:
          deps?.animeTraceEnabled ??
          Boolean(appEnv.IMAGE_SEARCH_ANIMETRACE_ENABLED),
      })

      const merged = mergeLayerResults(orderCandidates(state.candidates))
      const result: ImageSearchResult = {
        layer: merged?.layer ?? 'none',
        confident: merged?.confident ?? false,
        layersTried: state.layersTried,
        results: merged?.results ?? [],
        traceMoe: state.traceMoeMeta,
        detections: state.detections,
        llmHint: state.llmHint,
      }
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
