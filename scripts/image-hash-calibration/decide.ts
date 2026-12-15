import { imageHashRepository } from '../../src/domains/search/repositories/image-hash'
import { createDeadline } from '../../src/domains/search/services/image-search/deadline'
import { hashStep } from '../../src/domains/search/services/image-search/hash-step'
import type { HashDeps } from '../../src/domains/search/services/image-search/hash-step'
import { computeImageHashes, hammingDistance } from '../../src/lib/image-hash'
import { type QueryResult, type Sample, SWEEP_MAX } from './types'

/**
 * Runs `bytes` through the real `hashStep` (real repository; only the anime
 * hydration is stubbed, to the bare `malId`) and also records the nearest
 * rows within SWEEP_MAX for the offline sweep.
 */
export const decide = async (
  sample: Sample,
  variant: string,
  bytes: Uint8Array
): Promise<QueryResult> => {
  const hashes = await computeImageHashes(bytes)
  const deps = {
    computeImageHashes: async () => hashes,
    findBySha256: imageHashRepository.findBySha256,
    findBySrc: imageHashRepository.findBySrc,
    findNearest: imageHashRepository.findNearest,
    findAnimeByMalIds: async (ids: number[]) => ids.map((malId) => ({ malId })),
    hydrate: async (rows: { malId: number }[]) => rows,
  } as unknown as HashDeps
  const deadline = createDeadline(5_000)
  const step = await hashStep({ bytes }, deps, deadline)
  deadline.dispose()
  const rows = await imageHashRepository.findNearest({
    phash: hashes.phash,
    dhash: hashes.dhash,
    maxPhashDistance: SWEEP_MAX,
    limit: 10,
  })
  const hit = step?.results[0] as unknown as { malId: number } | undefined
  return {
    group: sample.group,
    variant,
    src: sample.src,
    mediaType: sample.mediaType,
    trueAnime: sample.animeId,
    rows,
    truePhash: sample.phash
      ? hammingDistance(hashes.phash, sample.phash)
      : null,
    trueDhash: sample.dhash
      ? hammingDistance(hashes.dhash, sample.dhash)
      : null,
    matchType: step?.matchType ?? null,
    hitAnime: hit?.malId ?? null,
    phashHex: hashes.phash.toString(16).padStart(16, '0'),
    dhashHex: hashes.dhash.toString(16).padStart(16, '0'),
    sha256: hashes.sha256,
  }
}
