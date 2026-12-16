import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))

const mocks = vi.hoisted(() => ({
  loadOgSource: vi.fn(),
  loadOgArt: vi.fn(),
  renderOgImage: vi.fn(),
  charge: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({ redis: { eval: vi.fn() } }))
vi.mock('@seo/services/og-image/loaders', async (original) => ({
  ...(await original<object>()),
  loadOgSource: mocks.loadOgSource,
}))
vi.mock('@seo/services/og-image/poster', () => ({
  loadOgAvatars: vi.fn().mockResolvedValue([]),
  loadOgArt: mocks.loadOgArt,
  loadOgBanner: vi.fn().mockResolvedValue(null),
}))
vi.mock('@seo/services/og-image/render', () => ({
  renderOgImage: mocks.renderOgImage,
}))
vi.mock('@media/cache', () => ({
  mediaCache: {
    getFromUrl: vi.fn().mockResolvedValue(null),
    setFromUrl: vi.fn().mockResolvedValue(undefined),
  },
}))
vi.mock('@middleware/rate-limit', async (original) => ({
  ...(await original<object>()),
  chargeMediaMiss: mocks.charge,
}))

const { GET } = await import('@/pages/og/[...path]')
const { InfraError } = await import('@shared/errors/app-error')
const { ErrorCodes } = await import('@shared/errors/codes')
const { OgNotFoundError } = await import('@seo/services/og-image/loaders')
const { DEFAULT_OG_CARD } = await import(
  '@seo/services/og-image/cache/default-card'
)

const call = (path: string) =>
  GET({
    params: { path },
    request: new Request(`http://localhost/og/${path}`),
  } as never) as Promise<Response>

const source = { title: 'T', facts: [], posterUrl: null, shape: 'poster' }

describe('GET /og/*', () => {
  it('404s an unknown section without touching services', async () => {
    mocks.loadOgSource.mockClear()
    const response = await call('novel/1.png')
    expect(response.status).toBe(404)
    expect(mocks.loadOgSource).not.toHaveBeenCalled()
  })

  it('404s a missing entity', async () => {
    mocks.loadOgSource.mockRejectedValueOnce(new OgNotFoundError())
    expect((await call('anime/999.png')).status).toBe(404)
  })

  it('serves the PNG with the public cache header and charges the miss', async () => {
    mocks.charge.mockClear()
    mocks.loadOgSource.mockResolvedValueOnce(source)
    mocks.loadOgArt.mockResolvedValueOnce(null)
    mocks.renderOgImage.mockResolvedValueOnce(Buffer.from('png'))
    const response = await call('anime/10.png')
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/png')
    expect(response.headers.get('Cache-Control')).toBe(
      'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
    )
    expect(mocks.charge).toHaveBeenCalledTimes(1)
  })

  it('renders the default card for an adult entity, never its poster', async () => {
    mocks.loadOgArt.mockClear()
    mocks.renderOgImage.mockClear()
    mocks.loadOgSource.mockResolvedValueOnce({ ...source, unsafe: true })
    mocks.renderOgImage.mockResolvedValueOnce(Buffer.from('png'))
    const response = await call('anime/11.png')
    expect(response.status).toBe(200)
    expect(mocks.loadOgArt).not.toHaveBeenCalled()
    expect(mocks.renderOgImage).toHaveBeenCalledWith(DEFAULT_OG_CARD)
  })

  it('keys the disk cache by the v4 template so v3 cards are not served', async () => {
    const { mediaCache } = await import('@media/cache')
    mocks.loadOgSource.mockResolvedValueOnce(source)
    mocks.renderOgImage.mockResolvedValueOnce(Buffer.from('png'))
    await call('anime/13.png')
    expect(mediaCache.getFromUrl).toHaveBeenCalledWith(
      'og:v4:anime/13/-',
      expect.anything()
    )
  })

  it('503s with Retry-After and no-store on an infrastructure error', async () => {
    mocks.loadOgSource.mockRejectedValueOnce(
      new InfraError(ErrorCodes.DB_ERROR, 'down')
    )
    const response = await call('anime/12.png')
    expect(response.status).toBe(503)
    expect(response.headers.get('Retry-After')).toBe('30')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
})
