/**
 * Types of the hash layer 0 (S13, S14).
 *
 * @module domains/search/services/image-search/hash-types
 */

import type { AnimeDB } from '@anime/types'
import type { QueryHashes, computeQueryHashes } from '@lib/image-hash'
import type { animeFranchiseRepository } from '@search/repositories/anime-franchise'
import type { imageHashRepository } from '@search/repositories/image-hash'
import type { learnedImageHashRepository } from '@search/repositories/learned-image-hash'
import type { AnimeSearchCard } from '@search/types'

/** Injectable collaborators of the hash step. */
export type HashDeps = {
  computeQueryHashes: typeof computeQueryHashes
  findBySha256: typeof imageHashRepository.findBySha256
  findBySrc: typeof imageHashRepository.findBySrc
  findNearest: typeof imageHashRepository.findNearest
  learned: Pick<
    typeof learnedImageHashRepository,
    'findBySha256' | 'findNearest' | 'incrementHit'
  >
  /**
   * Franchise components of matched anime ids (S19); without it every anime
   * of a multi answer is its own group.
   */
  groupByFranchise?: typeof animeFranchiseRepository.groupByFranchise
  /**
   * Every franchise entry of the given ids (S25 watch order); falls back to
   * {@link HashDeps.groupByFranchise} (matched ids only).
   */
  franchiseComponents?: typeof animeFranchiseRepository.franchiseComponents
  findAnimeByMalIds: (malIds: number[]) => Promise<AnimeDB[]>
  hydrate: (rows: AnimeDB[]) => Promise<AnimeSearchCard[]>
}

/**
 * Per-request slot for the write-back: the query hashes the step computed, and
 * whether our cover confirmed the Vision LLM answer.
 */
export type HashContext = { hashes?: QueryHashes; coverMatch?: boolean }
