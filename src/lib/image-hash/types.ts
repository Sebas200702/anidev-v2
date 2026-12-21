/**
 * Types for the image-hash unit.
 *
 * @module lib/image-hash/types
 */

/** Perceptual hashes as unsigned 64-bit values. */
export interface PerceptualHashes {
  phash: bigint
  dhash: bigint
}

/** All hashes of one image; `sha256` is lowercase hex of the raw input bytes. */
export interface ImageHashes extends PerceptualHashes {
  sha256: string
}

/** One hashed view of a query image. */
export interface QueryHashVariant {
  label: 'original' | 'trimmed'
  phash: bigint
  dhash: bigint
}

/** Hashes of a query image: raw SHA-256 plus perceptual hashes per variant. */
export interface QueryHashes {
  /** Lowercase hex SHA-256 of the raw input bytes. */
  sha256: string
  /** `original` is always first; `trimmed` only when borders were removed. */
  variants: QueryHashVariant[]
  /** Near-uniform image: perceptual matching is unreliable. */
  lowInformation: boolean
}
