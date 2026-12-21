/**
 * Dependency overrides accepted by the image search service.
 *
 * @module domains/search/services/image-search/service-types
 */

import type { AnimeDB } from '@anime/types'
import type { imageSearchRepository } from '@search/repositories/image-search'
import type { AnimeSearchCard } from '@search/types'
import type { searchAnimeTrace } from './animetrace'
import type { CascadeOptionOverrides } from './cascade-options'
import type { EntryProviders } from './entry-providers'
import type { GroundedProviders } from './grounded-providers'
import type { HashDeps } from './hash-step'
import type { LearnedMemoryDeps } from './learned-memory'
import type { ImageSearchCacheDeps } from './result-cache'
import type { SceneProviders } from './scene-step'
import type { searchTraceMoe } from './trace-moe'
import type { searchWithVisionLlm } from './vision-llm'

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
