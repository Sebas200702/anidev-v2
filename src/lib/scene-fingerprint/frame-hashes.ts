/**
 * pHash and dHash of a decoded RGB24 frame, reusing `@lib/image-hash`.
 *
 * @module lib/scene-fingerprint/frame-hashes
 */
import { computeDhash } from '@lib/image-hash/dhash'
import { computePhash } from '@lib/image-hash/phash'
import type { PerceptualHashes } from '@lib/image-hash'

/** Perceptual hashes of a tightly packed RGB24 frame. */
export const frameHashes = async (
  data: Uint8Array,
  width: number,
  height: number
): Promise<PerceptualHashes> => {
  const raw = { data, width, height, channels: 3 as const }
  const [phash, dhash] = await Promise.all([
    computePhash(raw),
    computeDhash(raw),
  ])
  return { phash, dhash }
}
