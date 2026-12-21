/**
 * Tests for the session step with mocked Redis and repository (S29).
 *
 * @module domains/search/__tests__/services/scene-crowd-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const SECRET = 's'.repeat(32)
const envMock = vi.hoisted(() => ({
  env: { SCENE_CROWD_ENABLED: true, SCENE_CROWD_SECRET: 's'.repeat(32) } as {
    SCENE_CROWD_ENABLED: boolean
    SCENE_CROWD_SECRET?: string
  },
}))
vi.mock('@config/env', () => envMock)

const m = vi.hoisted(() => {
  const exec = vi.fn().mockResolvedValue([])
  const chain = { lpush: vi.fn(), ltrim: vi.fn(), exec }
  chain.lpush.mockReturnValue(chain)
  chain.ltrim.mockReturnValue(chain)
  return {
    exists: vi.fn(),
    set: vi.fn(),
    multi: vi.fn(() => chain),
    chain,
    hasNonCrowd: vi.fn(),
    getCovered: vi.fn(),
  }
})
vi.mock('@lib/cache', () => ({
  redis: { exists: m.exists, set: m.set, multi: m.multi },
}))
vi.mock('@search/repositories/scene-coverage', () => ({
  sceneCoverageRepository: {
    hasNonCrowdFrames: m.hasNonCrowd,
    getCovered: m.getCovered,
  },
}))

const { createSession } = await import('@search/services/scene-crowd/session')
const { hashIp } = await import('@search/services/scene-crowd/token')

const IP = '203.0.113.7'
const body = {
  animeId: 1,
  episode: 2,
  sourceId: '46.aniyan.sub',
  durationMs: 10_000,
}
beforeEach(() => {
  vi.clearAllMocks()
  envMock.env.SCENE_CROWD_ENABLED = true
  envMock.env.SCENE_CROWD_SECRET = SECRET
  m.exists.mockResolvedValue(0)
  m.set.mockResolvedValue('OK')
  m.hasNonCrowd.mockResolvedValue(false)
  m.getCovered.mockResolvedValue([])
  m.chain.lpush.mockReturnValue(m.chain)
  m.chain.ltrim.mockReturnValue(m.chain)
})

describe('createSession', () => {
  it('issues a token and the whole episode as wanted', async () => {
    const s = await createSession(body, IP)
    expect(s.token).toEqual(expect.any(String))
    expect(s.wanted).toEqual([{ startMs: 0, endMs: 10_000 }])
    expect(s.fps).toBe(3)
    expect(s.expiresAt).toBeGreaterThan(Date.now())
  })
  it('subtracts coverage and answers 1.5 fps for coarse devices', async () => {
    m.getCovered.mockResolvedValue([{ startMs: 0, endMs: 4000 }])
    const s = await createSession({ ...body, device: 'coarse' }, IP)
    expect(s.wanted).toEqual([{ startMs: 4000, endMs: 10_000 }])
    expect(s.fps).toBe(1.5)
  })
  it.each([
    ['disabled', () => (envMock.env.SCENE_CROWD_ENABLED = false)],
    ['no secret', () => (envMock.env.SCENE_CROWD_SECRET = undefined)],
    ['flagged IP', () => m.exists.mockResolvedValue(1)],
    ['indexer frames exist', () => m.hasNonCrowd.mockResolvedValue(true)],
    [
      'fully covered',
      () => m.getCovered.mockResolvedValue([{ startMs: 0, endMs: 10_000 }]),
    ],
  ])('returns a null token when %s', async (_name, arrange) => {
    arrange()
    const s = await createSession(body, IP)
    expect(s).toMatchObject({ token: null, wanted: [], expiresAt: null })
  })
  it('checks the flag with the IP hash, not the raw IP', async () => {
    await createSession(body, IP)
    const key = m.exists.mock.calls[0][0] as string
    expect(key).toBe(`scene:crowd:flag:v1:${hashIp(IP, SECRET)}`)
    expect(key).not.toContain(IP)
  })
})
