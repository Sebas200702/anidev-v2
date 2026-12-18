/**
 * Unit tests for the candidate set behind `/search/anime/img-<id>` (S27).
 *
 * @module domains/search/__tests__/services/image-candidates
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { buildImageCandidates } from '@search/services/image-search/image-candidates'
import { describe, expect, it } from 'vitest'

const card = (malId: number) => ({ malId }) as ImageSearchResult['results'][0]
const entry = (malId: number) => ({ malId }) as never

const result = (over: Partial<ImageSearchResult>): ImageSearchResult =>
  ({ results: [], ...over }) as ImageSearchResult

describe('buildImageCandidates', () => {
  it('returns the result ids in order without a franchise', () => {
    expect(
      buildImageCandidates(result({ results: [card(3), card(1), card(2)] }))
    ).toEqual([3, 1, 2])
  })

  it('ranks the franchise primary, then the watch order, then the results', () => {
    const franchise = {
      name: 'F',
      primary: card(10),
      imageEntry: null,
      watchOrder: [entry(10), entry(11), entry(12)],
    }
    expect(
      buildImageCandidates(
        result({ franchise, results: [card(12), card(99), card(10)] })
      )
    ).toEqual([10, 11, 12, 99])
  })

  it('puts the known image entry first, then the usual order', () => {
    const franchise = {
      name: 'F',
      primary: card(10),
      imageEntry: { malId: 12, confident: true },
      watchOrder: [entry(10), entry(11), entry(12)],
    }
    expect(
      buildImageCandidates(result({ franchise, results: [card(99)] }))
    ).toEqual([12, 10, 11, 99])
  })

  it('keeps the franchise primary first when the entry is unknown', () => {
    const franchise = {
      name: 'F',
      primary: card(10),
      imageEntry: null,
      watchOrder: [entry(11)],
    }
    expect(buildImageCandidates(result({ franchise }))).toEqual([10, 11])
  })

  it('is empty for an answer without matches', () => {
    expect(buildImageCandidates(result({}))).toEqual([])
  })
})
