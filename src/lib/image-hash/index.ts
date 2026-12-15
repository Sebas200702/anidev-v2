/**
 * Image hashing: SHA-256 (exact) and 64-bit pHash/dHash (perceptual).
 *
 * @module lib/image-hash
 */
export {
  computeImageHashes,
  computePerceptualHashes,
  IMAGE_HASH_VERSION,
  sha256Hex,
} from './hash'
export { fromSignedInt64, hammingDistance, toSignedInt64 } from './int64'
export { computeQueryHashes } from './query-hash'
export type {
  ImageHashes,
  PerceptualHashes,
  QueryHashes,
  QueryHashVariant,
} from './types'
