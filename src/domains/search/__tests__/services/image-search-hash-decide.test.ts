/**
 * Unit tests for the pure hash decision rule (S14, S13).
 *
 * @module domains/search/__tests__/services/image-search-hash-decide
 */
import {
  decideHash,
  type HashCandidate,
} from '@search/services/image-search/hash-decide'
import { describe, expect, it } from 'vitest'

const catalog = (
  animeId: number,
  p = 2,
  d = 3,
  kind: HashCandidate['kind'] = 'perceptual'
): HashCandidate => ({
  origin: 'catalog',
  kind,
  animeId,
  mediaType: 'poster',
  phashDistance: kind === 'exact' ? undefined : p,
  dhashDistance: kind === 'exact' ? undefined : d,
})
const learned = (
  animeId: number,
  source: NonNullable<HashCandidate['source']>,
  over: Partial<HashCandidate> = {}
): HashCandidate => ({
  origin: 'learned',
  kind: 'perceptual',
  animeId,
  source,
  status: 'active',
  learnedId: animeId * 10,
  phashDistance: 1,
  dhashDistance: 1,
  ...over,
})

describe('decideHash', () => {
  it('returns null without candidates or when none is in range', () => {
    expect(decideHash([])).toBeNull()
    expect(decideHash([catalog(1, 9, 3), catalog(1, 2, 11)])).toBeNull()
  })

  it('keeps the catalog semantics: in range and one anime', () => {
    expect(decideHash([catalog(1, 4, 5), catalog(1, 2, 3)])).toMatchObject({
      animeId: 1,
      matchType: 'perceptual_match',
      origin: 'catalog',
      phashDistance: 2,
      dhashDistance: 3,
    })
  })

  it('falls through when in-range candidates point to several animes', () => {
    expect(decideHash([catalog(1), catalog(2)])).toBeNull()
    expect(decideHash([learned(1, 'llm'), learned(2, 'trace_moe')])).toBeNull()
  })

  it('answers exact candidates as exact_match, first one of the tier', () => {
    expect(
      decideHash([catalog(7, 0, 0, 'exact'), catalog(8, 0, 0, 'exact')])
    ).toMatchObject({ animeId: 7, matchType: 'exact_match' })
  })

  it('prefers an exact candidate over a perceptual one of the same tier', () => {
    expect(decideHash([catalog(1), catalog(2, 0, 0, 'exact')])).toMatchObject({
      animeId: 2,
      matchType: 'exact_match',
    })
  })

  it('ranks user_confirmed > catalog > user_corrected > llm/trace_moe', () => {
    expect(
      decideHash([
        learned(4, 'trace_moe'),
        learned(3, 'user_corrected'),
        catalog(2),
        learned(1, 'user_confirmed'),
      ])
    ).toMatchObject({
      animeId: 1,
      origin: 'learned',
      learnedSource: 'user_confirmed',
      learnedId: 10,
    })
    expect(
      decideHash([learned(4, 'llm'), learned(3, 'user_corrected'), catalog(2)])
    ).toMatchObject({ animeId: 2, origin: 'catalog' })
    expect(
      decideHash([learned(4, 'llm'), learned(3, 'user_corrected')])
    ).toMatchObject({ animeId: 3, learnedSource: 'user_corrected' })
  })

  it('ignores an llm/trace_moe entry that conflicts with a catalog or user entry', () => {
    expect(decideHash([catalog(1), learned(2, 'llm')])).toMatchObject({
      animeId: 1,
    })
    // The conflicting entry is dropped even when the higher tier is ambiguous.
    expect(decideHash([catalog(1), catalog(2), learned(3, 'llm')])).toBeNull()
  })

  it('does not serve pending or rejected learned entries', () => {
    expect(
      decideHash([learned(1, 'user_corrected', { status: 'pending' })])
    ).toBeNull()
    expect(
      decideHash([learned(1, 'llm', { status: 'rejected' }), catalog(2)])
    ).toMatchObject({ animeId: 2 })
  })

  it('serves a correction once it is active (two users agreed)', () => {
    expect(
      decideHash([
        learned(1, 'llm'),
        learned(2, 'user_corrected', { status: 'active' }),
        learned(2, 'user_corrected', { status: 'active' }),
      ])
    ).toMatchObject({ animeId: 2, learnedSource: 'user_corrected' })
  })

  it('answers a learned exact hit as exact_match with its source', () => {
    expect(
      decideHash([
        learned(5, 'llm', {
          kind: 'exact',
          phashDistance: undefined,
          dhashDistance: undefined,
        }),
      ])
    ).toMatchObject({
      animeId: 5,
      matchType: 'exact_match',
      origin: 'learned',
      learnedSource: 'llm',
    })
  })
})
