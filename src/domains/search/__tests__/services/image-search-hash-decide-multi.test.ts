/**
 * Unit tests for the multi-anime decision of the hash layer (S19).
 *
 * @module domains/search/__tests__/services/image-search-hash-decide-multi
 */

import {
  type HashCandidate,
  decideHash,
} from '@search/services/image-search/hash-decide'
import {
  decideHashOutcome,
  matchRank,
} from '@search/services/image-search/hash-decide-multi'
import { describe, expect, it } from 'vitest'

const exact = (animeId: number): HashCandidate => ({
  origin: 'catalog',
  kind: 'exact',
  animeId,
  mediaType: 'poster',
})
const perc = (animeId: number, p: number, d: number): HashCandidate => ({
  origin: 'catalog',
  kind: 'perceptual',
  animeId,
  mediaType: 'poster',
  phashDistance: p,
  dhashDistance: d,
})
const learned = (
  animeId: number,
  source: 'user_confirmed' | 'llm'
): HashCandidate => ({
  origin: 'learned',
  kind: 'exact',
  animeId,
  learnedId: animeId * 10,
  source,
  status: 'active',
})

describe('decideHashOutcome (S19)', () => {
  it('returns null without usable candidates', () => {
    expect(decideHashOutcome([])).toBeNull()
    expect(decideHashOutcome([perc(1, 9, 3)])).toBeNull()
  })

  it('is the single decision of decideHash for one anime', () => {
    const c = [perc(1, 3, 4), perc(1, 6, 9)]
    expect(decideHashOutcome(c)).toEqual({
      kind: 'single',
      decision: decideHash(c),
    })
    const e = [exact(2), exact(2)]
    expect(decideHashOutcome(e)).toEqual({
      kind: 'single',
      decision: decideHash(e),
    })
  })

  it('returns one best decision per anime for several perceptual anime', () => {
    const out = decideHashOutcome([perc(1, 5, 5), perc(2, 1, 1), perc(1, 2, 2)])
    expect(out?.kind).toBe('multi')
    if (out?.kind !== 'multi') return
    expect(out.decisions.map((d) => [d.animeId, d.phashDistance])).toEqual([
      [2, 1],
      [1, 2],
    ])
  })

  it('treats several exact anime as multi and ignores perceptual rows then', () => {
    const out = decideHashOutcome([exact(3), perc(4, 0, 0), exact(1)])
    expect(out?.kind).toBe('multi')
    if (out?.kind !== 'multi') return
    expect(out.decisions.map((d) => d.animeId)).toEqual([1, 3])
    expect(out.decisions.every((d) => d.matchType === 'exact_match')).toBe(true)
  })

  it('keeps only the best tier: a user confirmation beats other anime', () => {
    const out = decideHashOutcome([learned(1, 'user_confirmed'), exact(2)])
    expect(out).toEqual({
      kind: 'single',
      decision: decideHash([learned(1, 'user_confirmed')]),
    })
    const auto = decideHashOutcome([exact(2), learned(1, 'llm')])
    expect(auto?.kind).toBe('single')
  })

  it('ranks exact before perceptual, then by distances', () => {
    const e = decideHashOutcome([exact(1), exact(2)])
    const p = decideHashOutcome([perc(1, 1, 1), perc(2, 1, 2)])
    if (e?.kind !== 'multi' || p?.kind !== 'multi') throw new Error('multi')
    const [eFirst] = e.decisions
    const [pFirst, pSecond] = p.decisions
    if (!(eFirst && pFirst && pSecond)) throw new Error('decisions')
    expect(matchRank(eFirst)).toEqual([0, 0, 0])
    expect(matchRank(pFirst)).toEqual([1, 1, 1])
    expect(matchRank(pSecond)).toEqual([1, 1, 2])
  })
})
