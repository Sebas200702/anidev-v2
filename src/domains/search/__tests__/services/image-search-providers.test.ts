/**
 * Unit tests for Layer 1-3 image search provider clients:
 * trace.moe and AnimeTrace.
 *
 * @module domains/search/__tests__/services/image-search-providers
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockEnv: Record<string, string | undefined> = {
  TRACE_MOE_API_KEY: undefined,
  TRACE_MOE_BASE_URL: 'https://api.trace.moe',
  ANIMETRACE_BASE_URL: 'https://api.animetrace.com',
}

vi.mock('@config/env', () => ({
  env: mockEnv,
}))

const cacheGetMock = vi.fn()
const cacheSetMock = vi.fn()
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: cacheGetMock,
  cacheSet: cacheSetMock,
}))

vi.mock('@utils/logger-util', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
  },
}))

const { createProxyPool } = await import(
  '@search/services/image-search/proxy-pool'
)
const { searchTraceMoe, TRACE_MOE_CONFIDENT_SIMILARITY } = await import(
  '@search/services/image-search/trace-moe'
)
const { getAnimeTraceModels, searchAnimeTrace } = await import(
  '@search/services/image-search/animetrace'
)
const SAMPLE_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0])

describe('searchTraceMoe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockEnv.TRACE_MOE_API_KEY = undefined
    mockEnv.TRACE_MOE_BASE_URL = 'https://api.trace.moe'
  })

  it('returns confident=true when top hit similarity >= 0.87', async () => {
    mockEnv.TRACE_MOE_API_KEY = 'secret-trace-key'
    const fetcher = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          frameCount: 1000,
          error: '',
          result: [
            {
              anilist: { id: 1, isAdult: false },
              filename: 'Cowboy Bebop - 01.mp4',
              episode: 1,
              from: 10.5,
              to: 12.0,
              similarity: 0.93,
              video: 'https://media.trace.moe/video/1',
              image: 'https://media.trace.moe/image/1',
            },
          ],
        }),
        { status: 200 }
      )
    }) as unknown as typeof fetch

    const result = await searchTraceMoe(
      { bytes: SAMPLE_BYTES, mimeType: 'image/png' },
      { fetcher }
    )

    expect(result.confident).toBe(true)
    expect(result.topHit).toEqual({
      anilistId: 1,
      episode: 1,
      from: 10.5,
      to: 12.0,
      similarity: 0.93,
      filename: 'Cowboy Bebop - 01.mp4',
      videoUrl: 'https://media.trace.moe/video/1',
      imageUrl: 'https://media.trace.moe/image/1',
      isAdult: false,
    })
    expect(result.hits).toHaveLength(1)
    expect(TRACE_MOE_CONFIDENT_SIMILARITY).toBe(0.87)

    const [url, init] = (fetcher as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.trace.moe/search?anilistInfo&cutBorders')
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({
      'Content-Type': 'image/png',
      'x-trace-key': 'secret-trace-key',
    })
  })

  it('returns confident=false when similarity < 0.87', async () => {
    const fetcher = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          result: [
            {
              anilist: 21,
              filename: 'One Piece - 10.mp4',
              episode: 10,
              from: 5,
              to: 6,
              similarity: 0.81,
              video: 'https://media.trace.moe/v',
              image: 'https://media.trace.moe/i',
            },
          ],
        }),
        { status: 200 }
      )
    }) as unknown as typeof fetch

    const result = await searchTraceMoe(
      { url: 'https://example.com/frame.jpg' },
      { fetcher }
    )

    expect(result.confident).toBe(false)
    expect(result.topHit?.anilistId).toBe(21)
    expect(result.topHit?.similarity).toBe(0.81)

    const [url, init] = (fetcher as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0] as [string, RequestInit]
    expect(url).toBe(
      'https://api.trace.moe/search?anilistInfo&cutBorders&url=https%3A%2F%2Fexample.com%2Fframe.jpg'
    )
    expect(init.method).toBe('GET')
  })

  it('filters out adult (isAdult=true) hits', async () => {
    const fetcher = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          result: [
            {
              anilist: { id: 999, isAdult: true },
              filename: 'Adult.mp4',
              episode: 1,
              from: 1,
              to: 2,
              similarity: 0.99,
              video: 'v1',
              image: 'i1',
            },
            {
              anilist: { id: 5114, isAdult: false },
              filename: 'FMA.mp4',
              episode: 3,
              from: 4,
              to: 5,
              similarity: 0.88,
              video: 'v2',
              image: 'i2',
            },
          ],
        }),
        { status: 200 }
      )
    }) as unknown as typeof fetch

    const result = await searchTraceMoe({ bytes: SAMPLE_BYTES }, { fetcher })

    expect(result.hits).toHaveLength(1)
    expect(result.topHit?.anilistId).toBe(5114)
    expect(result.confident).toBe(true)
  })

  it('falls back gracefully on upstream HTTP or network errors', async () => {
    const httpFailFetcher = vi.fn(async () => {
      return new Response('Rate limited', { status: 429 })
    }) as unknown as typeof fetch

    const res1 = await searchTraceMoe(
      { bytes: SAMPLE_BYTES },
      { fetcher: httpFailFetcher }
    )
    expect(res1.confident).toBe(false)
    expect(res1.topHit).toBeNull()
    expect(res1.hits).toEqual([])
    expect(res1.error).toContain('429')

    const networkFailFetcher = vi.fn(async () => {
      throw new Error('ECONNREFUSED')
    }) as unknown as typeof fetch

    const res2 = await searchTraceMoe(
      { bytes: SAMPLE_BYTES },
      { fetcher: networkFailFetcher }
    )
    expect(res2.confident).toBe(false)
    expect(res2.topHit).toBeNull()
    expect(res2.error).toBe('ECONNREFUSED')
  })
})

describe('searchAnimeTrace', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockEnv.ANIMETRACE_BASE_URL = 'https://api.animetrace.com'
    cacheGetMock.mockResolvedValue(null)
    cacheSetMock.mockResolvedValue(undefined)
  })

  it('discovers models dynamically via /v1/model/list and posts multipart /v1/search', async () => {
    const calls: Array<{ url: string; init?: RequestInit; proxyUrl?: string }> =
      []
    const fetcher = vi.fn(
      async (url: string, init?: RequestInit, proxyUrl?: string) => {
        calls.push({ url, init, proxyUrl })
        if (url.endsWith('/v1/model/list')) {
          return new Response(
            JSON.stringify({
              code: 17720,
              data: [
                {
                  id: 'disabled-model',
                  name: 'Disabled Model',
                  enabled: false,
                  default: true,
                },
                {
                  id: 'pre_stable',
                  name: 'Pre Stable',
                  enabled: true,
                  default: false,
                },
                {
                  id: 'animetrace-yuri-4.2',
                  name: 'AnimeTrace Yuri 4.2',
                  enabled: true,
                  default: true,
                },
              ],
            }),
            { status: 200 }
          )
        }
        return new Response(
          JSON.stringify({
            code: 17720,
            data: [
              {
                box: [10, 20, 100, 200],
                not_confident: false,
                character: [
                  {
                    work: 'Frieren: Beyond Journey’s End',
                    character: 'Frieren',
                  },
                  {
                    work: 'Sousou no Frieren',
                    character: 'Fern',
                  },
                  {
                    work: 'Low Prob Tail Work',
                    character: 'Other',
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        )
      }
    )

    const pool = createProxyPool(['http://proxy-a:8080'])
    const result = await searchAnimeTrace(
      { bytes: SAMPLE_BYTES, mimeType: 'image/jpeg' },
      { fetcher, pool }
    )

    expect(calls).toHaveLength(2)
    expect(calls[0]?.url).toBe('https://api.animetrace.com/v1/model/list')
    expect(calls[1]?.url).toBe('https://api.animetrace.com/v1/search')
    expect(calls[1]?.init?.method).toBe('POST')

    const form = calls[1]?.init?.body as FormData
    expect(form).toBeInstanceOf(FormData)
    expect(form.get('model')).toBe('animetrace-yuri-4.2')
    expect(form.get('is_multi')).toBe('1')
    expect(form.get('ai_detect')).toBe('1')
    expect(form.get('file')).toBeTruthy()

    expect(result.confident).toBe(true)
    expect(result.workTitles).toEqual([
      'Frieren: Beyond Journey’s End',
      'Sousou no Frieren',
    ])
    expect(result.detections).toHaveLength(1)
    expect(cacheSetMock).toHaveBeenCalledWith(
      'image-search:animetrace:models:v2',
      ['animetrace-yuri-4.2', 'pre_stable'],
      { ttlSeconds: 21_600 }
    )
  })

  it('rotates proxy when first proxy returns code 17728 and second proxy succeeds', async () => {
    cacheGetMock.mockResolvedValue(['dynamic_model_v2'])
    const seenProxies: Array<string | undefined> = []

    const fetcher = vi.fn(
      async (_url: string, _init?: RequestInit, proxyUrl?: string) => {
        seenProxies.push(proxyUrl)
        if (proxyUrl === 'http://proxy-1:8080') {
          return new Response(
            JSON.stringify({ code: 17728, message: 'Usage limit reached' }),
            { status: 200 }
          )
        }
        return new Response(
          JSON.stringify({
            code: 17720,
            data: [
              {
                box: [0, 0, 50, 50],
                not_confident: false,
                character: [
                  { work: 'Steins;Gate', character: 'Kurisu Makise' },
                ],
              },
            ],
          }),
          { status: 200 }
        )
      }
    )

    const pool = createProxyPool(['http://proxy-1:8080', 'http://proxy-2:8080'])
    const result = await searchAnimeTrace(
      { url: 'https://example.com/img.png' },
      { fetcher, pool }
    )

    expect(seenProxies).toEqual(['http://proxy-1:8080', 'http://proxy-2:8080'])
    expect(result.confident).toBe(true)
    expect(result.workTitles).toEqual(['Steins;Gate'])
  })

  it.each([
    ['HTTP 429 with code 17737', 429],
    ['HTTP 200 with code 17737', 200],
  ])('stops without retrying on quota code 17737 (%s)', async (_n, status) => {
    cacheGetMock.mockResolvedValue(['dynamic_model_v2'])
    const fetcher = vi.fn(
      async () =>
        new Response(JSON.stringify({ code: 17737, message: 'quota' }), {
          status,
        })
    )
    const pool = createProxyPool(['http://proxy-1:8080', 'http://proxy-2:8080'])
    const result = await searchAnimeTrace(
      { url: 'https://example.com/img.png' },
      { fetcher, pool }
    )
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(result.confident).toBe(false)
    expect(result.error).toBeDefined()
  })

  it('marks confident=false when all detections have not_confident=true', async () => {
    cacheGetMock.mockResolvedValue(['dynamic_model_v2'])
    const fetcher = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          code: 17720,
          data: [
            {
              box: [1, 2, 3, 4],
              not_confident: true,
              character: [{ work: 'Chainsaw Man', character: 'Makima' }],
            },
          ],
        }),
        { status: 200 }
      )
    })

    const pool = createProxyPool([])
    const result = await searchAnimeTrace(
      { bytes: SAMPLE_BYTES },
      { fetcher, pool }
    )

    expect(result.confident).toBe(false)
    expect(result.workTitles).toEqual(['Chainsaw Man'])
    expect(result.detections[0]?.notConfident).toBe(true)
  })

  it('falls back cleanly when cache throws during getAnimeTraceModels', async () => {
    cacheGetMock.mockRejectedValue(new Error('Redis down'))
    const fetcher = vi.fn(async () => {
      return new Response(
        JSON.stringify({ code: 17720, data: ['fallback_model'] }),
        { status: 200 }
      )
    })

    const pool = createProxyPool([])
    const models = await getAnimeTraceModels({ fetcher, pool })
    expect(models).toEqual(['fallback_model'])
  })
})

describe('deadline signal support (S8)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('no provider fetches when the signal is already aborted', async () => {
    const signal = AbortSignal.abort()
    const fetcher = vi.fn() as unknown as typeof fetch
    const proxyFetcher = vi.fn()
    const input = { bytes: SAMPLE_BYTES }

    const trace = await searchTraceMoe(input, { fetcher, signal })
    const anime = await searchAnimeTrace(input, {
      fetcher: proxyFetcher,
      pool: createProxyPool([]),
      signal,
    })

    expect(trace.error).toBe('aborted')
    expect(anime.error).toBe('aborted')
    expect(fetcher).not.toHaveBeenCalled()
    expect(proxyFetcher).not.toHaveBeenCalled()
  })

  it('passes a signal that follows the external one to fetch', async () => {
    const ctrl = new AbortController()
    let seen: AbortSignal | undefined
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      seen = init?.signal ?? undefined
      return new Response(JSON.stringify({ result: [] }), { status: 200 })
    }) as unknown as typeof fetch

    await searchTraceMoe(
      { bytes: SAMPLE_BYTES },
      { fetcher, signal: ctrl.signal }
    )
    expect(seen?.aborted).toBe(false)
    ctrl.abort()
    expect(seen?.aborted).toBe(true)
  })

  it('animetrace starts no new proxy retry after the signal aborts', async () => {
    cacheGetMock.mockResolvedValue(null)
    const ctrl = new AbortController()
    const fetcher = vi.fn(async () => {
      ctrl.abort()
      throw new Error('network down')
    })
    const pool = createProxyPool([
      'http://proxy-1:8080',
      'http://proxy-2:8080',
      'http://proxy-3:8080',
    ])

    const result = await searchAnimeTrace(
      { url: 'https://example.com/a.png' },
      { fetcher, pool, model: 'm', signal: ctrl.signal }
    )

    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(result.confident).toBe(false)
    expect(result.error).toBeDefined()
  })

  it('model-list fetch stops retrying once the signal aborts', async () => {
    cacheGetMock.mockResolvedValue(null)
    const ctrl = new AbortController()
    const fetcher = vi.fn(async () => {
      ctrl.abort()
      throw new Error('network down')
    })
    const pool = createProxyPool(['http://proxy-1:8080', 'http://proxy-2:8080'])

    const models = await getAnimeTraceModels({
      fetcher,
      pool,
      signal: ctrl.signal,
    })

    expect(models).toEqual([])
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
