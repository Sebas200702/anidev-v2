/**
 * Scene fingerprints of video frames: MPEG-7 Color Layout (trace.moe's
 * descriptor) plus pHash/dHash, with trace.moe distance and similarity.
 *
 * @module lib/scene-fingerprint
 */
export { colorLayout } from './color-layout'
export { l2Distance, mpeg7Distance, traceMoeSimilarity } from './distance'
export { frameHashes } from './frame-hashes'
export { cutBorders } from './cut-borders'
export type { CropBox } from './cut-borders'
export { groupMatches } from './group-matches'
export type { Hit, Match } from './group-matches'
export {
  percentile,
  scoreQuery,
  sweepThresholds,
  zeroFpPoint,
} from './search-metrics'
export { topK } from './top-k'
