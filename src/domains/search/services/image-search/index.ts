/**
 * Public exports for the 3-layer image search service and proxy pool.
 *
 * @module domains/search/services/image-search
 */

export {
  type AnimeTraceCharacter,
  type AnimeTraceDetection,
  type AnimeTraceSearchResult,
  getAnimeTraceModels,
} from './animetrace'
export {
  createProxyPool,
  getScraperProxyPool,
  type ProxyPool,
  parseProxyLine,
} from './proxy-pool'
export { hydrateAnimeCards } from './hydrate'
export { buildImageCandidates } from './image-candidates'
export * from './scene-config'
export { submitFeedback } from './feedback'
export { readResultById, storeResultForPage } from './cached-result'
export { buildResultId, parseResultId } from './result-id'
export { type ImageSearchDeps, imageSearchService } from './service'
export type { TraceMoeHit, TraceMoeSearchResult } from './trace-moe'
export type {
  ImageInput,
  ImageSearchLayer,
  ImageSearchMode,
  ProxyEntry,
  ProxyFetcher,
} from './types'
export type {
  VisionLlmCandidate,
  VisionLlmSearchResult,
} from './vision-llm'
