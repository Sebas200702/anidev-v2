/**
 * Tests for the batch step with mocked Redis and repository (S29).
 *
 * @module domains/search/__tests__/services/scene-crowd-batch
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

const { submitBatch } = await import('@search/services/scene-crowd/batch')
const { issueToken, hashIp } = await import(
  '@search/services/scene-crowd/token'
)
const { SceneCrowdConflictError } = await import(
  '@search/services/scene-crowd/errors'
)

const IP = '203.0.113.7'
const H = 'a'.repeat(16)
const batch = (token: string, startMs = 0, endMs = 2000) => ({
  token,
  startMs,
  endMs,
  frames: [
    { t: startMs, p: H, d: H },
    { t: startMs + 400, p: H, d: H },
  ],
})
const token = () =>
  issueToken({ animeId: 1, episode: 2, sourceId: 'src', ip: IP }, SECRET).token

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

describe('submitBatch', () => {
  it('enqueues a valid batch, bounded, with the single-use key', async () => {
    await submitBatch(batch(token()), IP)
    expect(m.set).toHaveBeenCalledWith(
      expect.stringMatching(/^scene:crowd:used:v1:.+:0$/),
      '1',
      'EX',
      expect.any(Number),
      'NX'
    )
    expect(m.chain.lpush).toHaveBeenCalledWith(
      'scene:crowd:queue:v1',
      expect.any(String)
    )
    expect(m.chain.ltrim).toHaveBeenCalledWith('scene:crowd:queue:v1', 0, 1999)
    const entry = JSON.parse(m.chain.lpush.mock.calls[0][1] as string)
    expect(entry).toMatchObject({
      animeId: 1,
      episode: 2,
      sourceId: 'src',
      startMs: 0,
      endMs: 2000,
      ipHash: hashIp(IP, SECRET),
    })
    expect(JSON.stringify(entry)).not.toContain(IP)
  })
  it('401s when the feature is off, token bad, IP different or IP flagged', async () => {
    const t = token()
    await expect(submitBatch(batch('bad.token'), IP)).rejects.toMatchObject({
      code: 'AUTH_INVALID_TOKEN',
    })
    await expect(submitBatch(batch(t), '198.51.100.1')).rejects.toMatchObject({
      code: 'AUTH_INVALID_TOKEN',
    })
    m.exists.mockResolvedValue(1)
    await expect(submitBatch(batch(t), IP)).rejects.toMatchObject({
      code: 'AUTH_INVALID_TOKEN',
    })
    m.exists.mockResolvedValue(0)
    envMock.env.SCENE_CROWD_ENABLED = false
    await expect(submitBatch(batch(t), IP)).rejects.toMatchObject({
      code: 'AUTH_INVALID_TOKEN',
    })
    expect(m.chain.lpush).not.toHaveBeenCalled()
  })
  it('401s on an expired token', async () => {
    const t = token()
    const later = Date.now() + 7 * 60 * 60 * 1000
    await expect(submitBatch(batch(t), IP, later)).rejects.toMatchObject({
      code: 'AUTH_INVALID_TOKEN',
    })
  })
  it('409s when the range overlaps coverage or the episode is indexed', async () => {
    m.getCovered.mockResolvedValue([{ startMs: 1000, endMs: 3000 }])
    await expect(submitBatch(batch(token()), IP)).rejects.toBeInstanceOf(
      SceneCrowdConflictError
    )
    m.getCovered.mockResolvedValue([])
    m.hasNonCrowd.mockResolvedValue(true)
    await expect(submitBatch(batch(token()), IP)).rejects.toBeInstanceOf(
      SceneCrowdConflictError
    )
    expect(m.set).not.toHaveBeenCalled()
  })
  it('409s when the token was already used for that startMs', async () => {
    m.set.mockResolvedValue(null)
    await expect(submitBatch(batch(token()), IP)).rejects.toBeInstanceOf(
      SceneCrowdConflictError
    )
    expect(m.chain.lpush).not.toHaveBeenCalled()
  })
})
