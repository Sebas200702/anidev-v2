/**
 * Unit tests for the cross-layer candidate merge.
 *
 * @module domains/search/__tests__/services/image-search-merge
 */

import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import { describe, expect, it } from 'vitest'
import { mergeLayerResults } from '../../services/image-search/merge'

const card = (malId: number) =>
  ({ malId, title: `t${malId}` }) as AnimeSearchCard

describe('mergeLayerResults', () => {
  it('returns null when no layer has results', () => {
    expect(
      mergeLayerResults([{ layer: 'trace_moe', confident: true, results: [] }])
    ).toBeNull()
  })

  it('agreement across layers ranks first and is confident', () => {
    const merged = mergeLayerResults([
      { layer: 'trace_moe', confident: false, results: [card(1), card(2)] },
      { layer: 'animetrace', confident: false, results: [card(3), card(2)] },
    ])
    expect(merged?.confident).toBe(true)
    expect(merged?.layer).toBe('trace_moe')
    expect(merged?.results.map((c) => c.malId)).toEqual([2, 1, 3])
  })

  it('prefers the highest-priority confident layer without agreement', () => {
    const merged = mergeLayerResults([
      { layer: 'trace_moe', confident: false, results: [card(1)] },
      { layer: 'animetrace', confident: true, results: [card(3)] },
    ])
    expect(merged).toEqual({
      layer: 'animetrace',
      confident: true,
      results: [card(3)],
    })
  })

  it('falls back to the first non-empty layer, deduplicated', () => {
    const merged = mergeLayerResults([
      { layer: 'trace_moe', confident: false, results: [card(1), card(1)] },
      { layer: 'vision_llm', confident: false, results: [card(4)] },
    ])
    expect(merged?.confident).toBe(false)
    expect(merged?.layer).toBe('trace_moe')
    expect(merged?.results.map((c) => c.malId)).toEqual([1])
  })
})
