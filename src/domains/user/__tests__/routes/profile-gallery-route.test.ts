/**
 * Route test for `GET /api/profile-gallery`: public, cacheable gallery.
 *
 * @module domains/user/__tests__/routes/profile-gallery-route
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

const { getGallery } = vi.hoisted(() => ({ getGallery: vi.fn() }))
vi.mock('@user/services/profile-gallery', () => ({
  profileGalleryService: { getGallery },
}))

const { GET } = await import('../../../../pages/api/profile-gallery')

const call = () =>
  (GET as unknown as (ctx: unknown) => Promise<Response>)({
    request: new Request('http://localhost:4321/api/profile-gallery'),
    locals: {},
  })

beforeEach(() => getGallery.mockReset())

describe('GET /api/profile-gallery', () => {
  it('returns the gallery with a public LONG cache policy', async () => {
    const groups = [{ animeId: 1, title: 'A', characters: [], banners: [] }]
    getGallery.mockResolvedValue(groups)

    const res = await call()

    expect(res.status).toBe(200)
    expect((await res.json()).data).toEqual(groups)
    const cache = res.headers.get('Cache-Control') ?? ''
    expect(cache).toContain('public')
    expect(cache).toContain('s-maxage=3600')
  })
})
