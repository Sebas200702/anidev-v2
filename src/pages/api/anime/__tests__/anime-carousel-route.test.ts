/**
 * Route tests for `GET /api/anime/carousel`.
 *
 * @module pages/api/anime/__tests__/anime-carousel-route
 * @remarks
 * Real validation, error-handling and response schema; only the service is
 * mocked. The response schema is enforced, so a malformed carousel item fails
 * as `500 RESPONSE_VALIDATION_ERROR`.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { getCarousel } = vi.hoisted(() => ({ getCarousel: vi.fn() }))
vi.mock('@anime/services/anime-carousel', () => ({
  animeCarouselService: { getCarousel },
}))

const { GET } = await import('@/pages/api/anime/carousel')

type RouteFn = (ctx: unknown) => Promise<Response>

const item = {
  malId: 1,
  title: 'Cowboy Bebop',
  clearLogo: '/media/anime/1/logo/large',
  bannerImage: '/media/anime/1/banner/large',
  description: 'Bounty hunters in space.',
  genres: [{ malId: 1, name: 'Action', url: '/anime?genre=1' }],
  score: 8.75,
  year: 1998,
  season: 'spring',
}

const theme = { genre: 'Action', years: { from: 2013, to: 2019 } }

const call = () =>
  (GET as RouteFn)({
    request: new Request('http://localhost:4321/api/anime/carousel'),
    params: {},
  })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/anime/carousel', () => {
  it('returns the slides with their theme in a 200 envelope', async () => {
    getCarousel.mockResolvedValue({ theme, items: [item] })

    const res = await call()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual([item])
    expect(body.meta).toEqual({ theme })
    expect(getCarousel).toHaveBeenCalledTimes(1)
  })

  it('returns an empty list when nothing is featured', async () => {
    getCarousel.mockResolvedValue({ theme, items: [] })

    const res = await call()

    expect(res.status).toBe(200)
    expect((await res.json()).data).toEqual([])
  })

  it('answers 500 when the service returns an item that breaks the contract', async () => {
    getCarousel.mockResolvedValue({
      theme,
      items: [{ ...item, score: 'high' }],
    })

    const res = await call()

    expect(res.status).toBe(500)
  })

  it('maps a service failure to an error envelope', async () => {
    getCarousel.mockRejectedValue(new Error('boom'))

    const res = await call()
    const body = await res.json()

    expect(res.status).toBeGreaterThanOrEqual(500)
    expect(body.data).toBeNull()
  })
})

describe('GET /api/anime/carousel — edge cache', () => {
  it('marks a fresh 200 as publicly cacheable', async () => {
    getCarousel.mockResolvedValue({ theme, items: [item] })

    const res = await call()

    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
    )
  })

  it('does not cache an error response', async () => {
    getCarousel.mockRejectedValue(new Error('boom'))

    const res = await call()

    expect(res.status).toBe(500)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })
})
