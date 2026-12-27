/**
 * @module pages/media/__tests__/media-route-miss-budget
 *
 * Regression tests for the split `/media` rate limit: the real route, the real
 * `withCache` and the real media cache keys run, so a cache hit is proven not
 * to spend the strict miss budget. Only Redis, the disk store and the origin
 * pipeline are mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: () => Promise.resolve({ hash: 'sig', tags: [] }),
  toAssetETag: (key: string) => `"${key}"`,
}))

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost:4321',
  },
}))

const mocks = vi.hoisted(() => ({
  counts: new Map<string, number>(),
  isRedisDown: { value: false },
  store: new Map<string, unknown>(),
  resolveMediaCandidates: vi.fn(),
  fetchImageBuffer: vi.fn(),
  optimize: vi.fn(),
}))

vi.mock('@lib/cache/client', () => ({
  redis: {
    eval: vi.fn(async (_script: string, _keyCount: number, key: string) => {
      if (mocks.isRedisDown.value) throw new Error('ECONNREFUSED')
      const count = (mocks.counts.get(key) ?? 0) + 1
      mocks.counts.set(key, count)
      return [count, 41]
    }),
  },
}))
vi.mock('@media/cache/media-cache/store', () => ({
  readCachedMedia: async (key: string) => mocks.store.get(key) ?? null,
  writeCachedMedia: async (key: string, value: unknown) =>
    void mocks.store.set(key, value),
  readRawMeta: async () => null,
  writeRawMeta: async () => {},
}))
vi.mock('@media/services/resolve-media', () => ({
  resolveMedia: vi.fn(),
  resolveMediaCandidates: mocks.resolveMediaCandidates,
}))
vi.mock('@media/services/fetch-image-buffer', () => ({
  fetchImageBuffer: mocks.fetchImageBuffer,
}))
vi.mock('@media/services/image-optimizer', () => ({
  optimizeMediaImageBuffer: mocks.optimize,
}))

const { GET } = await import('@/pages/media/[...path]')

const CLIENT_IP = '198.51.100.77'
const MISS_KEY = `rl:media:${CLIENT_IP}`
const RATE_LIMITED_BODY = JSON.stringify({
  data: null,
  status: 429,
  error: 'Too many requests',
  code: 'RATE_LIMITED',
  meta: {},
})

const requestMedia = (path: string, query = '') => {
  const url = `http://localhost/media/${path}${query}`
  return GET({
    request: new Request(url, { headers: { 'cf-connecting-ip': CLIENT_IP } }),
    url: new URL(url),
    params: { path },
  } as never) as Promise<Response>
}

beforeEach(() => {
  mocks.counts.clear()
  mocks.store.clear()
  mocks.isRedisDown.value = false
  vi.clearAllMocks()
  mocks.resolveMediaCandidates.mockResolvedValue([
    { src: 'https://cdn.example/a.jpg' },
  ])
  mocks.fetchImageBuffer.mockResolvedValue(Buffer.from([1, 2]))
  mocks.optimize.mockResolvedValue({
    buffer: Buffer.from([9]),
    mimeType: 'image/webp',
  })
})

describe('/media miss budget (real cache keys)', () => {
  it('charges a miss once and a repeated hit nothing', async () => {
    expect((await requestMedia('anime/20/poster/large')).status).toBe(200)
    expect((await requestMedia('anime/20/poster/large')).status).toBe(200)

    expect(mocks.counts.get(MISS_KEY)).toBe(1)
    expect(mocks.resolveMediaCandidates).toHaveBeenCalledTimes(1)
  })

  it('answers 429 over budget without touching the origin', async () => {
    mocks.counts.set(MISS_KEY, 300)

    const response = await requestMedia('anime/21/poster/large')

    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('41')
    expect(await response.text()).toBe(RATE_LIMITED_BODY)
    expect(mocks.resolveMediaCandidates).not.toHaveBeenCalled()
    expect(mocks.fetchImageBuffer).not.toHaveBeenCalled()
  })

  it('still serves a cached image when the budget is spent', async () => {
    await requestMedia('anime/22/poster/large')
    mocks.counts.set(MISS_KEY, 1000)

    expect((await requestMedia('anime/22/poster/large')).status).toBe(200)
  })

  it('charges validation failures and limits them over budget', async () => {
    expect((await requestMedia('anime/20/poster/large', '?w=5')).status).toBe(
      400
    )
    expect(mocks.counts.get(MISS_KEY)).toBe(1)

    mocks.counts.set(MISS_KEY, 300)
    const response = await requestMedia('anime/20/poster/large', '?w=5')

    expect(response.status).toBe(429)
    expect(await response.text()).toBe(RATE_LIMITED_BODY)
  })

  it('fails open when Redis is down', async () => {
    mocks.isRedisDown.value = true

    expect((await requestMedia('anime/24/poster/large')).status).toBe(200)
    expect(mocks.resolveMediaCandidates).toHaveBeenCalledTimes(1)
  })
})
