/**
 * Route tests for the printed-media endpoints under `/api/manga`.
 *
 * @module pages/api/manga/__tests__/manga-routes
 * @remarks
 * Drives the real request-validation + error-handling wrappers with mocked
 * services. The real response schemas validate realistic fixtures, so these cover wiring:
 * query coercion → service call → success envelope, and the 404 for a work
 * that does not exist.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mangaCardFixture as card,
  mangaDetailsFixture,
} from '@manga/__tests__/fixtures/manga-response-fixtures'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { getList, getDetails } = vi.hoisted(() => ({
  getList: vi.fn(),
  getDetails: vi.fn(),
}))

vi.mock('@manga/services/manga-list/service', () => ({
  mangaListService: { getMangaList: getList },
  mapMangaFilters: (params: unknown) => params,
}))
vi.mock('@manga/services/manga-detail', () => ({
  mangaDetailsService: { getMangaDetails: getDetails },
}))

const { GET: listRoute } = await import('@/pages/api/manga/index')
const { GET: detailRoute } = await import('@/pages/api/manga/[malId]/index')

describe('GET /api/manga', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getList.mockResolvedValue({
      value: { list: [card], total: 1 },
      isStale: false,
    })
  })

  it('returns the paginated list with the total', async () => {
    const response = await listRoute({
      request: new Request(
        'http://localhost/api/manga?page=1&limit=10&type=novel'
      ),
      params: {},
      locals: {},
    } as never)

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.data).toHaveLength(1)
    expect(body.data[0].malId).toBe(1)
    expect(body.meta.total).toBe(1)
    expect(getList).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 10, type: 'novel' })
    )
  })

  it('rejects an invalid page', async () => {
    const response = await listRoute({
      request: new Request('http://localhost/api/manga?page=0'),
      params: {},
      locals: {},
    } as never)

    expect(response.status).toBe(400)
    expect(getList).not.toHaveBeenCalled()
  })
})

describe('GET /api/manga/:malId', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getDetails.mockResolvedValue({
      value: mangaDetailsFixture,
      isStale: false,
    })
  })

  it('returns the work detail', async () => {
    const response = await detailRoute({
      request: new Request('http://localhost/api/manga/1'),
      params: { malId: '1' },
      locals: {},
    } as never)

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.data.malId).toBe(1)
    expect(getDetails).toHaveBeenCalledWith(1)
  })

  it('is edge-cacheable: user-independent, even with a language cookie', async () => {
    const response = await detailRoute({
      request: new Request('http://localhost/api/manga/1', {
        headers: { cookie: 'manga-language=es' },
      }),
      params: { malId: '1' },
      locals: {},
    } as never)

    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it('answers 404 for an unknown work', async () => {
    getDetails.mockRejectedValue(
      new (await import('@shared/errors/app-error')).DomainError(
        'MANGA_NOT_FOUND',
        'Manga not found',
        { malId: 99999999 }
      )
    )

    const response = await detailRoute({
      request: new Request('http://localhost/api/manga/99999999'),
      params: { malId: '99999999' },
      locals: {},
    } as never)

    expect(response.status).toBe(404)
    const body = await response.json()
    expect(body.data).toBeNull()
    expect(body.code).toBe('MANGA_NOT_FOUND')
  })

  it('rejects a non-numeric id', async () => {
    const response = await detailRoute({
      request: new Request('http://localhost/api/manga/abc'),
      params: { malId: 'abc' },
      locals: {},
    } as never)

    expect(response.status).toBe(400)
    expect(getDetails).not.toHaveBeenCalled()
  })
})
