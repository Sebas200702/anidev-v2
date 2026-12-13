/**
 * Search showcase card loaders: pick the requested record, else the first.
 *
 * @module domains/search/__tests__/showcase/loaders-cards
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  loadCatalogPage: vi.fn(),
  splitResults: vi.fn(),
  buildTopResultView: vi.fn(),
  loadAll: vi.fn(),
  loadLanding: vi.fn(),
}))
vi.mock('@search/showcase/loaders', () => ({
  loadCatalogPage: m.loadCatalogPage,
}))
vi.mock('@search/components/search-results', () => ({
  splitResults: m.splitResults,
}))
vi.mock('@search/components/search-top-result', () => ({
  buildTopResultView: m.buildTopResultView,
}))
vi.mock('@search/services/search-page', () => ({
  searchPageService: { loadAll: m.loadAll, loadLanding: m.loadLanding },
}))

const {
  loadAllSections,
  loadCharacterCard,
  loadLanding,
  loadRowCard,
  loadTopResult,
} = await import('@search/showcase/loaders-cards')

beforeEach(() => vi.resetAllMocks())

describe('loadCharacterCard', () => {
  const page = (list: { malId: number }[]) => ({
    result: { type: 'characters', list },
  })

  it('picks the requested character', async () => {
    m.loadCatalogPage.mockResolvedValue(page([{ malId: 1 }, { malId: 2 }]))
    await expect(loadCharacterCard({ recordId: 2 } as never)).resolves.toEqual({
      character: { malId: 2 },
    })
  })

  it('falls back to the first character', async () => {
    m.loadCatalogPage.mockResolvedValue(page([{ malId: 1 }, { malId: 2 }]))
    await expect(loadCharacterCard({ recordId: 99 } as never)).resolves.toEqual(
      { character: { malId: 1 } }
    )
  })

  it('has nothing for an empty or other-typed page', async () => {
    m.loadCatalogPage.mockResolvedValueOnce(page([]))
    await expect(loadCharacterCard({} as never)).resolves.toBeUndefined()
    m.loadCatalogPage.mockResolvedValueOnce({ result: { type: 'anime' } })
    await expect(loadCharacterCard({} as never)).resolves.toBeUndefined()
    m.loadCatalogPage.mockResolvedValueOnce(undefined)
    await expect(loadCharacterCard({} as never)).resolves.toBeUndefined()
  })
})

describe('loadRowCard', () => {
  it('matches the row id of the requested record', async () => {
    m.loadCatalogPage.mockResolvedValue({ result: {} })
    m.splitResults.mockReturnValue({
      rows: [{ id: 'anime-1' }, { id: 'anime-7' }],
    })
    await expect(
      loadRowCard('anime')({ recordId: 7 } as never)
    ).resolves.toEqual({ row: { id: 'anime-7' } })
  })

  it('falls back to the first row', async () => {
    m.loadCatalogPage.mockResolvedValue({ result: {} })
    m.splitResults.mockReturnValue({ rows: [{ id: 'anime-1' }] })
    await expect(
      loadRowCard('anime')({ recordId: 7 } as never)
    ).resolves.toEqual({ row: { id: 'anime-1' } })
  })

  it('has nothing without a page or rows', async () => {
    m.loadCatalogPage.mockResolvedValueOnce(undefined)
    await expect(loadRowCard('anime')({} as never)).resolves.toBeUndefined()
    m.loadCatalogPage.mockResolvedValueOnce({ result: {} })
    m.splitResults.mockReturnValue({ rows: [] })
    await expect(loadRowCard('anime')({} as never)).resolves.toBeUndefined()
  })
})

describe('loadTopResult', () => {
  it('builds the view of the featured result', async () => {
    const featured = { type: 'anime' }
    m.loadAll.mockResolvedValue({ featured })
    m.buildTopResultView.mockReturnValue({ title: 'T' })
    await expect(loadTopResult()).resolves.toEqual({ view: { title: 'T' } })
    expect(m.buildTopResultView).toHaveBeenCalledWith(
      featured,
      'Top match',
      expect.stringContaining('best match')
    )
  })

  it('has nothing without a featured result or view', async () => {
    m.loadAll.mockResolvedValueOnce({ featured: undefined })
    await expect(loadTopResult()).resolves.toBeUndefined()
    m.loadAll.mockResolvedValueOnce({ featured: { type: 'anime' } })
    m.buildTopResultView.mockReturnValue(undefined)
    await expect(loadTopResult()).resolves.toBeUndefined()
  })
})

describe('loadLanding', () => {
  it('returns the view when any count is known', async () => {
    const view = { counts: [{ total: null }, { total: 3 }] }
    m.loadLanding.mockResolvedValue(view)
    await expect(loadLanding()).resolves.toEqual({ view })
  })

  it('has nothing when every count is unknown', async () => {
    m.loadLanding.mockResolvedValue({ counts: [{ total: null }] })
    await expect(loadLanding()).resolves.toBeUndefined()
  })
})

describe('loadAllSections', () => {
  it('returns the groups when some has hits', async () => {
    const groups = [{ list: [] }, { list: [1] }]
    m.loadAll.mockResolvedValue({ groups })
    await expect(loadAllSections()).resolves.toMatchObject({ groups })
  })

  it('has nothing when every group is empty', async () => {
    m.loadAll.mockResolvedValue({ groups: [{ list: [] }] })
    await expect(loadAllSections()).resolves.toBeUndefined()
  })
})
