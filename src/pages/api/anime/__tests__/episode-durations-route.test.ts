/**
 * @module pages/api/anime/__tests__/episode-durations-route.test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const m = vi.hoisted(() => ({ getEpisodeDurations: vi.fn() }))
vi.mock('@anime/services/anime-episodes', () => ({ animeEpisodesService: m }))

const { GET } = await import(
  '@/pages/api/anime/[malId]/episodes/[number]/durations'
)

const call = (locals: object) =>
  (GET as unknown as (ctx: unknown) => Promise<Response>)({
    request: new Request(
      'http://localhost:4321/api/anime/813/episodes/1/durations'
    ),
    params: { malId: '813', number: '1' },
    locals,
  })

beforeEach(() =>
  m.getEpisodeDurations.mockReset().mockResolvedValue({ '1.sun.sub': 1453.4 })
)

describe('GET /api/anime/:malId/episodes/:number/durations', () => {
  it('answers the length of each source', async () => {
    const response = await call({ user: { id: 'u1' } })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect((await response.json()).data).toEqual({ '1.sun.sub': 1453.4 })
    expect(m.getEpisodeDurations).toHaveBeenCalledWith(813, 1)
  })

  it('measures nothing for somebody without a session', async () => {
    expect((await call({})).status).toBe(401)
    expect(m.getEpisodeDurations).not.toHaveBeenCalled()
  })
})
