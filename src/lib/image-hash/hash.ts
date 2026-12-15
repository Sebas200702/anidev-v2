/**
 * SHA-256 and combined image hashing.
 *
 * @module lib/image-hash/hash
 */
import { createHash } from 'node:crypto'
import { computeDhash } from './dhash'
import { computePhash } from './phash'
import type { ImageHashes, PerceptualHashes } from './types'

/** Bump when the hash algorithms change so the backfill re-hashes rows. */
export const IMAGE_HASH_VERSION = 1

/** Lowercase hex SHA-256 of the raw bytes. */
export const sha256Hex = (bytes: Uint8Array): string =>
  createHash('sha256').update(bytes).digest('hex')

/** pHash and dHash of the decoded image. */
export const computePerceptualHashes = async (
  bytes: Uint8Array
): Promise<PerceptualHashes> => {
  const [phash, dhash] = await Promise.all([
    computePhash(bytes),
    computeDhash(bytes),
  ])
  return { phash, dhash }
}

/** SHA-256 of the raw bytes plus both perceptual hashes. */
export const computeImageHashes = async (
  bytes: Uint8Array
): Promise<ImageHashes> => ({
  sha256: sha256Hex(bytes),
  ...(await computePerceptualHashes(bytes)),
})
