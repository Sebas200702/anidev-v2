/**
 * Route tests for the manga chapter, page and image endpoints.
 *
 * @module pages/api/manga/__tests__/manga-chapters-route
 * @remarks
 * Real validation + error-handling wrappers and the real response schemas;
 * only the services are mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  getPages: vi.fn(),
  fetchImage: vi.fn(),
  resolveChapterNumber: vi.fn(),
}))
vi.mock('@manga/services/manga-full', () => ({
  mangaFullService: {
    getMangaFullByMalId: async () => ({
      value: { malId: 13, title: 'Demo', titles: [] },
    }),
  },
}))
vi.mock('@manga/utils/resolve-chapter-number', () => ({
  resolveChapterNumber: mocks.resolveChapterNumber,
}))
vi.mock('@manga/services/manga-chapters', () => ({
  mangaChaptersService: { list: mocks.list },
}))
vi.mock('@manga/services/manga-pages', () => ({
  mangaPagesService: { getPages: mocks.getPages },
}))
vi.mock('@manga/services/manga-image', () => ({
  mangaImageService: { fetchImage: mocks.fetchImage },
}))

const { GET: chaptersRoute } =
  await import('@/pages/api/manga/[malId]/chapters')
const { GET: pagesRoute } =
  await import('@/pages/api/manga/[malId]/chapters/[chapterId]/pages')
const { GET: imageRoute } = await import('@/pages/api/manga/image/[token]')
const { streamSignatureInvalid } = await import('@streaming/errors')

const call = (route: unknown, params: Record<string, string>, query = '') =>
  (route as (ctx: unknown) => Promise<Response>)({
    params,
    request: new Request(`http://localhost:4321/api/manga/x${query}`),
    url: new URL(`http://localhost:4321/api/manga/x${query}`),
  })

beforeEach(() => vi.clearAllMocks())

describe('GET /api/manga/:malId/chapters', () => {
  it('returns the state with no-store and forwards the language', async () => {
    mocks.list.mockResolvedValue({
      chapters: [
        {
          id: 1,
          number: 1,
          language: 'es-419',
          title: null,
          pageCount: 20,
          providers: ['mangadex'],
        },
      ],
      languages: [{ language: 'es-419', count: 1 }],
      pending: true,
    })
    const response = await call(chaptersRoute, { malId: '13' }, '?lang=es-419')
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    const body = await response.json()
    expect(body.data.pending).toBe(true)
    expect(body.data.chapters[0].providers).toEqual(['mangadex'])
    expect(mocks.list).toHaveBeenCalledWith(13, 'es-419')
  })

  it('rejects a non numeric malId', async () => {
    const response = await call(chaptersRoute, { malId: 'abc' })
    expect(response.status).toBe(400)
  })
})

describe('GET /api/manga/:malId/chapters/:chapterId/pages', () => {
  it('returns signed page urls with no-store', async () => {
    mocks.getPages.mockResolvedValue({
      chapter: { id: 5, number: 3, language: 'en' },
      provider: 'mangadex',
      pages: [{ index: 0, url: '/api/manga/image/abc.def' }],
    })
    const response = await call(pagesRoute, { malId: '13', chapterId: '5' })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect((await response.json()).data.pages).toHaveLength(1)
    expect(mocks.getPages).toHaveBeenCalledWith(13, 5, undefined)
  })

  it('finds the source of a numbered chapter, or answers no pages', async () => {
    mocks.getPages.mockResolvedValue({ provider: null, pages: [] })
    mocks.resolveChapterNumber.mockResolvedValueOnce(9)
    const params = { malId: '13', chapterId: 'n10.5' }
    await call(pagesRoute, params, '?lang=es')
    expect(mocks.resolveChapterNumber).toHaveBeenCalledWith({
      target: { malId: 13, title: 'Demo', synonyms: [] },
      number: 10.5,
      language: 'es',
    })
    expect(mocks.getPages).toHaveBeenCalledWith(13, 9, undefined)

    mocks.getPages.mockClear()
    mocks.resolveChapterNumber.mockResolvedValueOnce(undefined)
    const response = await call(pagesRoute, params)
    expect(response.status).toBe(200)
    expect((await response.json()).data.pages).toEqual([])
    expect(mocks.getPages).not.toHaveBeenCalled()
  })

  it('passes the server the reader chose', async () => {
    mocks.getPages.mockResolvedValue({ provider: 'olympus', pages: [] })
    const params = { malId: '13', chapterId: '5' }
    await call(pagesRoute, params, '?provider=olympus')
    expect(mocks.getPages).toHaveBeenCalledWith(13, 5, 'olympus')
  })

  it('rejects a malformed chapter id', async () => {
    const response = await call(pagesRoute, { malId: '13', chapterId: 'nope' })
    expect(response.status).toBe(400)
  })

  it('answers 200 with no pages when nothing resolves (silent)', async () => {
    mocks.getPages.mockResolvedValue({
      chapter: undefined,
      provider: null,
      pages: [],
    })
    const response = await call(pagesRoute, { malId: '13', chapterId: '5' })
    expect(response.status).toBe(200)
    expect((await response.json()).data.pages).toEqual([])
  })
})

describe('GET /api/manga/image/:token', () => {
  it('passes the image response through', async () => {
    mocks.fetchImage.mockResolvedValue(
      new Response(new Uint8Array([1, 2]), {
        headers: { 'content-type': 'image/webp' },
      })
    )
    const response = await call(imageRoute, { token: 'abcdefghijk.sig' })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
  })

  it('asks for the light size only when the query says so', async () => {
    mocks.fetchImage.mockResolvedValue(new Response(new Uint8Array([1])))
    await call(imageRoute, { token: 'abcdefghijk.sig' }, '?size=light')
    expect(mocks.fetchImage).toHaveBeenLastCalledWith(
      'abcdefghijk.sig',
      'light'
    )
    await call(imageRoute, { token: 'abcdefghijk.sig' })
    expect(mocks.fetchImage).toHaveBeenLastCalledWith(
      'abcdefghijk.sig',
      undefined
    )
    const bad = await call(
      imageRoute,
      { token: 'abcdefghijk.sig' },
      '?size=huge'
    )
    expect(bad.status).toBe(400)
  })

  it('maps an invalid token to a 401 JSON error', async () => {
    mocks.fetchImage.mockRejectedValue(streamSignatureInvalid())
    const response = await call(imageRoute, { token: 'abcdefghijk.sig' })
    expect(response.status).toBe(401)
    expect((await response.json()).code).toBe('SIGNATURE_INVALID')
  })
})
