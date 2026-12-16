import { imageHashRepository } from '../../src/domains/search/repositories/image-hash'
import { createDeadline } from '../../src/domains/search/services/image-search/deadline'
import {
  defaultHashDeps,
  type HashDeps,
  hashStep,
} from '../../src/domains/search/services/image-search/hash-step'
import { computeImageHashes, hammingDistance } from '../../src/lib/image-hash'
import { type QueryResult, type Sample, SWEEP_MAX } from './types'

/** Collaborator calls that rejected: `hashStep` swallows them (cascade falls through). */
export const depFailures = { count: 0, first: null as unknown }

const counted = <A extends unknown[], R>(fn: (...a: A) => R) =>
  ((...args: A): R => {
    const fail = (err: unknown) => {
      depFailures.count++
      depFailures.first ??= err
      throw err
    }
    try {
      const out = fn(...args)
      return out instanceof Promise ? (out.catch(fail) as R) : out
    } catch (err) {
      return fail(err)
    }
  }) as (...a: A) => R

/**
 * The production deps (`defaultHashDeps`: query hashes with trimmed variant,
 * catalog repository, learned memory), each call wrapped to count failures.
 * Only the anime hydration is reduced to the bare row (`malId`).
 */
export const buildDeps = (): HashDeps => {
  const d = defaultHashDeps(async (rows) => rows as never)
  return {
    computeQueryHashes: counted(d.computeQueryHashes),
    findBySha256: counted(d.findBySha256),
    findBySrc: counted(d.findBySrc),
    findNearest: counted(d.findNearest),
    learned: {
      findBySha256: counted(d.learned.findBySha256),
      findNearest: counted(d.learned.findNearest),
      incrementHit: d.learned.incrementHit,
    },
    findAnimeByMalIds: counted(d.findAnimeByMalIds),
    hydrate: d.hydrate,
  }
}

/**
 * Runs `bytes` through the real `hashStep` (production deps) and also records
 * the nearest rows of the original hashes within SWEEP_MAX for the offline
 * sweep.
 */
export const decide = async (
  sample: Sample,
  variant: string,
  bytes: Uint8Array
): Promise<QueryResult> => {
  const hashes = await computeImageHashes(bytes)
  const deadline = createDeadline(5_000)
  const step = await hashStep({ bytes }, buildDeps(), deadline)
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
