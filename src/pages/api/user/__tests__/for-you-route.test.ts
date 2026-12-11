/**
 * Route tests for `GET /api/user/playlists/for-you`.
 *
 * @module pages/api/user/__tests__/for-you-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@user/services', () => ({ forYouService: { get } }))

const { GET } = await import('../playlists/for-you')
const call = createUserRouteCaller('/api/user/playlists/for-you')

beforeEach(() => vi.clearAllMocks())

describe('GET /api/user/playlists/for-you', () => {
  it('answers 401 without a session', async () => {
    const res = await call(GET, { locals: {} })
    expect(res.status).toBe(401)
    expect(get).not.toHaveBeenCalled()
  })

  it('returns the recommendation for the signed-in user, uncached', async () => {
    get.mockResolvedValue({ source: 'popular', tracks: [] })
    const res = await call(GET)
    expect(res.status).toBe(200)
    expect(get).toHaveBeenCalledWith('u1')
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    const body = await res.json()
    expect(body.data).toEqual({ source: 'popular', tracks: [] })
    expect(body.meta.count).toBe(0)
  })
})
