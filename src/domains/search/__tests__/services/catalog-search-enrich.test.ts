/**
 * Tests for {@link enrichCatalogPage}.
 *
 * @module domains/search/__tests__/services/catalog-search-enrich
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const repository = vi.hoisted(() => ({
  getAnime: vi.fn(),
  getManga: vi.fn(),
  getCharacters: vi.fn(),
  getStaff: vi.fn(),
  getArtists: vi.fn(),
}))
vi.mock('@search/repositories/search-enrichment', () => ({
  searchEnrichmentRepository: repository,
}))

const { enrichCatalogPage } = await import(
  '@search/services/catalog-search/enrich'
)

describe('enrichCatalogPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    for (const load of Object.values(repository)) load.mockResolvedValue([])
  })

  it('loads the whole page with one batched call and merges by id', async () => {
    repository.getAnime.mockResolvedValue([
      {
        malId: 52991,
        titleEnglish: "Frieren: Beyond Journey's End",
        season: 'fall',
        episodes: 28,
        rank: 1,
        studio: 'Madhouse',
      },
    ])
    const page = {
      type: 'anime' as const,
      list: [{ malId: 52991 }, { malId: 1 }] as never,
      total: 2,
    }

    const result = await enrichCatalogPage(page)

    expect(repository.getAnime).toHaveBeenCalledTimes(1)
    expect(repository.getAnime).toHaveBeenCalledWith([52991, 1])
    expect(result.total).toBe(2)
    expect(result.list).toEqual([
      expect.objectContaining({ malId: 52991, studio: 'Madhouse', rank: 1 }),
      expect.objectContaining({ malId: 1, studio: null, rank: null }),
    ])
  })

  it.each([
    ['manga', 'getManga', { malId: 2 }, [2]],
    ['characters', 'getCharacters', { malId: 3 }, [3]],
    ['staff', 'getStaff', { malId: 4 }, [4]],
    ['artists', 'getArtists', { id: 6 }, [6]],
  ] as const)('enriches %s through %s', async (type, method, card, ids) => {
    await enrichCatalogPage({ type, list: [card] as never, total: 1 })

    expect(repository[method]).toHaveBeenCalledWith(ids)
    for (const [name, load] of Object.entries(repository)) {
      if (name !== method) expect(load).not.toHaveBeenCalled()
    }
  })

  it('skips the query for an empty page; music and studios pass through', async () => {
    await enrichCatalogPage({ type: 'anime', list: [], total: 0 })
    const music = { type: 'music' as const, list: [] as never, total: 0 }
    const studios = {
      type: 'studios' as const,
      list: [
        {
          malId: 569,
          name: 'MAPPA',
          works: 124,
          established: null,
          role: 'studio',
          imageUrl: null,
        },
      ],
      total: 1,
    }

    expect(await enrichCatalogPage(music)).toEqual(music)
    expect(await enrichCatalogPage(studios)).toEqual(studios)
    for (const load of Object.values(repository)) {
      expect(load).not.toHaveBeenCalled()
    }
  })

  it('degrades to empty fields when the enrichment query fails', async () => {
    repository.getManga.mockRejectedValue(new Error('db down'))

    const { list } = await enrichCatalogPage({
      type: 'manga',
      list: [{ malId: 2 }] as never,
      total: 1,
    })

    expect(list).toEqual([
      {
        malId: 2,
        titleEnglish: null,
        titleJapanese: null,
        volumes: null,
        serialization: null,
      },
    ])
  })
})
