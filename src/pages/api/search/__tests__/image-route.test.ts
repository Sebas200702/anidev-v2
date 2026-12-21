/**
 * Route tests for `POST /api/search/image`.
 *
 * @module pages/api/search/__tests__/image-route
 */
import { imageSearchResponseSchema } from '@search/schemas/image-search-schema'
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

const { searchByImage, storeResultForPage } = vi.hoisted(() => ({
  searchByImage: vi.fn(),
  storeResultForPage: vi.fn(),
}))
vi.mock('@search/services/image-search', () => ({
  imageSearchService: { searchByImage },
  storeResultForPage,
}))

const { POST, MAX_IMAGE_BYTES } = await import('@/pages/api/search/image')

const mockResult = {
  layer: 'trace_moe' as const,
  confident: true,
  layersTried: ['trace_moe' as const],
  results: [],
  traceMoe: {
    anilistId: 1,
    episode: 1,
    from: 10,
    to: 12,
    similarity: 0.95,
    filename: 'ep1.mp4',
    videoUrl: null,
    imageUrl: null,
  },
  detections: [],
  llmHint: null,
}

const call = (request: Request) =>
  POST({
    request,
    params: {},
    locals: {},
  } as never)

describe('POST /api/search/image', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchByImage.mockResolvedValue(mockResult)
    storeResultForPage.mockResolvedValue(null)
  })

  it('returns the page id of the stored result (S26)', async () => {
    const id = `trace_moe-${'c'.repeat(64)}`
    storeResultForPage.mockResolvedValue(id)
    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://x.test/a.png',
          mode: 'trace_moe',
        }),
      })
    )
    const body = await response.json()
    expect(body.data).toEqual({ ...mockResult, id })
    expect(imageSearchResponseSchema.safeParse(body).success).toBe(true)
    expect(storeResultForPage).toHaveBeenCalledWith(
      'trace_moe',
      expect.objectContaining({ url: 'https://x.test/a.png' }),
      mockResult
    )
  })

  it('handles valid multipart/form-data upload and returns 200', async () => {
    const form = new FormData()
    const payload = new Uint8Array([0xff, 0xd8, 0xff, 0xe0])
    form.append(
      'image',
      new File([payload], 'frame.jpg', { type: 'image/jpeg' })
    )
    form.append('mode', 'trace_moe')

    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        body: form,
      })
    )

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.data).toEqual(mockResult)
    expect(body.status).toBe(200)
    expect(searchByImage).toHaveBeenCalledTimes(1)
    expect(searchByImage).toHaveBeenCalledWith({
      bytes: payload,
      mimeType: 'image/jpeg',
      mode: 'trace_moe',
    })
  })

  it('handles valid application/json url request and returns 200', async () => {
    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com/frame.png',
          mode: 'auto',
        }),
      })
    )

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.data).toEqual(mockResult)
    expect(body.status).toBe(200)
    expect(searchByImage).toHaveBeenCalledWith({
      url: 'https://example.com/frame.png',
      mimeType: undefined,
      mode: 'auto',
    })
  })

  it('returns 400 when image is missing in multipart/form-data', async () => {
    const form = new FormData()
    form.append('mode', 'auto')

    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        body: form,
      })
    )

    expect(response.status).toBe(400)
    expect(searchByImage).not.toHaveBeenCalled()
  })

  it('returns 413 when uploaded file exceeds 5 MiB', async () => {
    const form = new FormData()
    const oversized = new Uint8Array(MAX_IMAGE_BYTES + 1)
    form.append(
      'image',
      new File([oversized], 'large.png', { type: 'image/png' })
    )

    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        body: form,
      })
    )

    expect(response.status).toBe(413)
    expect(searchByImage).not.toHaveBeenCalled()
  })

  it('returns 400 when uploaded file has an invalid mime type', async () => {
    const form = new FormData()
    form.append(
      'image',
      new File(['hello'], 'notes.txt', { type: 'text/plain' })
    )

    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        body: form,
      })
    )

    expect(response.status).toBe(400)
    expect(searchByImage).not.toHaveBeenCalled()
  })

  it('passes a hash-layer hit (matchType, hashMatch) through the response schema', async () => {
    const hashResult = {
      ...mockResult,
      layer: 'hash' as const,
      layersTried: ['hash' as const],
      traceMoe: null,
      matchType: 'perceptual_match' as const,
      hashMatch: { mediaType: 'poster', phashDistance: 3, dhashDistance: 4 },
    }
    searchByImage.mockResolvedValue(hashResult)
    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/frame.png' }),
      })
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(imageSearchResponseSchema.safeParse(body).success).toBe(true)
    expect(body.data).toEqual(hashResult)
  })
  it('passes a multi-anime answer (candidateGroups) through the response schema', async () => {
    const card = (malId: number) => ({
      malId,
      title: `Anime ${malId}`,
      year: 2020,
      status: 'Finished Airing',
      score: null,
      type: 'TV',
      imageUrl: 'https://example.com/a.jpg',
      smallImageUrl: 'https://example.com/a.jpg',
      altImageText: `Anime ${malId}`,
      titleEnglish: null,
      season: null,
      episodes: null,
      rank: null,
      studio: null,
    })
    const multiResult = {
      ...mockResult,
      layer: 'hash' as const,
      confident: false,
      layersTried: ['hash' as const],
      traceMoe: null,
      results: [card(1), card(2)],
      candidateGroups: [
        { franchise: 'Anime 1', results: [card(1)] },
        { franchise: 'Anime 2', results: [card(2)] },
      ],
      feedbackToken: 'tok',
    }
    searchByImage.mockResolvedValue(multiResult)
    const response = await call(
      new Request('http://localhost/api/search/image', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/frame.png' }),
      })
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    const parsed = imageSearchResponseSchema.safeParse(body)
    expect(parsed.success).toBe(true)
    expect(body.data.candidateGroups).toHaveLength(2)
  })
})
