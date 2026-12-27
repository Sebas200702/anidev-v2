/**
 * An exact sequel named by a model alone is a guess in the franchise block;
 * one confirmed with our own cover is not.
 *
 * @module domains/search/__tests__/services/image-search-franchise-model-only
 */
import type { AnimeDB } from '@anime/types'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { attachFranchise } from '@search/services/image-search/franchise-attach'
import type { CascadeState } from '@search/services/image-search/layers'
import type { MergedResult } from '@search/services/image-search/merge'
import type { AnimeSearchCard } from '@search/types'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

const row = (malId: number, year: number) =>
  ({
    malId,
    title: `BC ${malId}`,
    type: 'TV',
    year,
    airedFrom: new Date(`${year}-10-01`),
  }) as unknown as AnimeDB

const card = (r: { malId: number }) =>
  ({ malId: r.malId, title: `BC ${r.malId}` }) as unknown as AnimeSearchCard

const providers = {
  franchiseComponents: async () => [[1, 2]],
  findAnimeByMalIds: async () => [row(1, 2017), row(2, 2020)],
  hydrate: async (rows: AnimeDB[]) => rows.map(card),
}

const entryOf = async (
  layer: MergedResult['layer'],
  state: Partial<CascadeState>
) => {
  const merged = { layer, confident: true, results: [card({ malId: 2 })] }
  const found = await attachFranchise(
    {} as ImageSearchResult,
    state as CascadeState,
    merged,
    providers
  )
  return found.franchise?.imageEntry
}

describe('franchise entry of an exact answer', () => {
  it('is a guess when only a model supports it', async () => {
    expect(await entryOf('vision_llm', {})).toEqual({
      malId: 2,
      confident: false,
    })
  })

  it.each([
    ['a model and our cover', 'vision_llm', { coverMatch: true }],
    ['trace.moe', 'trace_moe', {}],
  ] as const)('is confident with %s', async (_name, layer, state) => {
    expect(await entryOf(layer, state)).toEqual({ malId: 2, confident: true })
  })
})
