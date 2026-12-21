/**
 * Unit tests for the image search page loader (S27).
 *
 * @module domains/search/__tests__/services/search-page-image
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const resolve = vi.fn()
const readResultById = vi.fn()
const hydrateAnimeCards = vi.fn()
const list = vi.fn()
const getPreview = vi.fn()

vi.mock('@search/services/search-facets', () => ({
  searchFacetsService: { resolve },
}))
vi.mock('@search/services/image-search', async () => ({
  readResultById,
  hydrateAnimeCards,
  buildImageCandidates: (
    await import('@search/services/image-search/image-candidates')
  ).buildImageCandidates,
}))
vi.mock('@search/repositories/image-candidates', () => ({
  imageCandidatesRepository: { list },
}))
vi.mock('@search/services/search-preview', () => ({
  searchPreviewService: { getPreview },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

const { loadImagePage } = await import(
  '@search/services/search-page/image-page'
)

const ID = `auto-${'b'.repeat(64)}`
const state = (over: Record<string, unknown> = {}) => ({
  type: 'anime' as const,
  img: ID,
  genre: [],
  status: [],
  format: [],
  page: 1,
  ...over,
})
const card = (malId: number) => ({ malId, title: `T${malId}` })
const stored = {
  results: [card(2), card(3)],
  franchise: {
    name: 'F',
    primary: card(1),
    imageEntry: null,
    watchOrder: [{ malId: 1 }, { malId: 2 }],
  },
}

describe('loadImagePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resolve.mockResolvedValue({ ok: true, filters: { genre: ['Action'] } })
    readResultById.mockResolvedValue(stored)
    list.mockResolvedValue({ rows: [{ malId: 1 }, { malId: 2 }], total: 3 })
    hydrateAnimeCards.mockResolvedValue([card(1), card(2)])
    getPreview.mockResolvedValue({ value: { type: 'anime' }, isStale: false })
  })

  it('restricts the catalog query to the candidate ids in rank order', async () => {
    const view = await loadImagePage(state({ genre: ['action'] }))
    expect(readResultById).toHaveBeenCalledWith(ID)
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({
        malIds: [1, 2, 3],
        byCandidateOrder: true,
        page: 1,
        filters: expect.objectContaining({ genre: ['Action'] }),
      })
    )
    expect(view).toMatchObject({
      ok: true,
      result: { type: 'anime', list: [card(1), card(2)], total: 3 },
      featured: { type: 'anime', card: card(1) },
      image: { result: stored, malIds: [1, 2, 3] },
    })
  })

  it('uses the chosen sort instead of the candidate order', async () => {
    await loadImagePage(state({ sort: 'score' }))
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({
        byCandidateOrder: false,
        filters: expect.objectContaining({ sort: 'score' }),
      })
    )
  })

  it('keeps the candidate order for sort-relevance', async () => {
    await loadImagePage(state({ sort: 'relevance' }))
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ byCandidateOrder: true })
    )
  })

  it('features nothing after page 1', async () => {
    const view = await loadImagePage(state({ page: 2 }))
    expect(view).toMatchObject({ ok: true, featured: undefined })
    expect(getPreview).not.toHaveBeenCalled()
  })

  it('answers an expired id with an empty page and no query', async () => {
    readResultById.mockResolvedValue(null)
    const view = await loadImagePage(state())
    expect(list).not.toHaveBeenCalled()
    expect(view).toMatchObject({
      ok: true,
      result: { type: 'anime', list: [], total: 0 },
      image: { result: null },
    })
  })

  it('answers not found for an unknown facet', async () => {
    resolve.mockResolvedValue({ ok: false })
    expect(await loadImagePage(state())).toEqual({ ok: false })
    expect(list).not.toHaveBeenCalled()
  })
})
