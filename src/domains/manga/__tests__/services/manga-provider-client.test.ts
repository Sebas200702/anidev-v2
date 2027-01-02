/**
 * Unit tests for the manga provider service client.
 *
 * @module domains/manga/__tests__/services/manga-provider-client
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    PROVIDER_SERVICE_URL: undefined as string | undefined,
    PROVIDER_SERVICE_SECRET: undefined as string | undefined,
    PROVIDER_SERVICE_TIMEOUT_MS: undefined as number | undefined,
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const { mangaProviderClient } =
  await import('@manga/services/manga-provider-client')

const fetchMock = vi.fn()
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

beforeEach(() => {
  envMock.env.PROVIDER_SERVICE_URL = 'http://scraper:3000/'
  envMock.env.PROVIDER_SERVICE_SECRET = 'secret'
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('mangaProviderClient.requestChaptersResolve', () => {
  it('is silent and skips the network when no service URL is set', async () => {
    envMock.env.PROVIDER_SERVICE_URL = undefined
    const result = await mangaProviderClient.requestChaptersResolve({
      malId: 13,
    })
    expect(result).toEqual({ resolved: false, complete: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts a first-mode request with the Bearer secret', async () => {
    fetchMock.mockResolvedValue(json({ resolved: true, complete: false }))
    const result = await mangaProviderClient.requestChaptersResolve({
      malId: 13,
      title: 'One Piece',
      synonyms: ['ワンピース'],
      forceRefresh: true,
    })
    expect(result).toEqual({ resolved: true, complete: false })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://scraper:3000/v1/resolve-manga')
    expect(init.headers.Authorization).toBe('Bearer secret')
    expect(JSON.parse(init.body)).toEqual({
      malId: 13,
      title: 'One Piece',
      synonyms: ['ワンピース'],
      forceRefresh: true,
      mode: 'first',
    })
  })

  it('passes the optional languages hint through, ignoring junk', async () => {
    fetchMock.mockResolvedValue(
      json({ resolved: true, languages: ['en', 'es', 3, null] })
    )
    const result = await mangaProviderClient.requestChaptersResolve({
      malId: 13,
    })
    expect(result).toEqual({
      resolved: true,
      complete: true,
      languages: ['en', 'es'],
    })
  })

  it('treats a missing complete flag as complete', async () => {
    fetchMock.mockResolvedValue(json({ resolved: true }))
    const result = await mangaProviderClient.requestChaptersResolve({
      malId: 13,
    })
    expect(result).toEqual({ resolved: true, complete: true })
  })

  it('absorbs non-2xx responses and network errors', async () => {
    const failed = { resolved: false, complete: true }
    fetchMock.mockResolvedValueOnce(json({}, 500))
    expect(
      await mangaProviderClient.requestChaptersResolve({ malId: 1 })
    ).toEqual(failed)
    fetchMock.mockRejectedValueOnce(new Error('boom'))
    expect(
      await mangaProviderClient.requestChaptersResolve({ malId: 2 })
    ).toEqual(failed)
  })
})

describe('mangaProviderClient.requestPages', () => {
  const request = { provider: 'mangadex', ref: 'abc', language: 'es-419' }

  it('returns the page urls and the image headers', async () => {
    fetchMock.mockResolvedValue(
      json({
        resolved: true,
        pages: [{ url: 'https://a/1.jpg' }, { url: 'https://a/2.jpg' }],
        headers: { Referer: 'https://site/' },
        pageCount: 2,
      })
    )
    const result = await mangaProviderClient.requestPages(request)
    expect(result).toEqual({
      status: 'ok',
      pages: ['https://a/1.jpg', 'https://a/2.jpg'],
      headers: { Referer: 'https://site/' },
    })
    expect(fetchMock.mock.calls[0][0]).toBe(
      'http://scraper:3000/v1/resolve-manga-pages'
    )
  })

  it('reports failed for unresolved, empty or broken answers', async () => {
    fetchMock.mockResolvedValueOnce(json({ resolved: false, pages: [] }))
    expect(await mangaProviderClient.requestPages(request)).toEqual({
      status: 'failed',
    })
    fetchMock.mockResolvedValueOnce(json({ resolved: true, pages: [] }))
    expect(await mangaProviderClient.requestPages(request)).toEqual({
      status: 'failed',
    })
    fetchMock.mockRejectedValueOnce(new Error('boom'))
    expect(await mangaProviderClient.requestPages(request)).toEqual({
      status: 'failed',
    })
  })

  it('returns format text and paragraphs for light novel chapters', async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        resolved: true,
        format: 'text',
        pages: [],
        text: ['Paragraph one.', 'Paragraph two.', 42],
        pageCount: 2,
      })
    )
    expect(await mangaProviderClient.requestPages(request)).toEqual({
      status: 'ok',
      format: 'text',
      pages: [],
      text: ['Paragraph one.', 'Paragraph two.'],
      headers: {},
    })
  })

  it('fails when format text has no paragraphs and no pages', async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        resolved: true,
        format: 'text',
        pages: [],
        text: [],
      })
    )
    expect(await mangaProviderClient.requestPages(request)).toEqual({
      status: 'failed',
    })
  })
})
