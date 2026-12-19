/**
 * Unit tests for the playback URL choice (direct vs `full` for mp4).
 *
 * @module domains/streaming/__tests__/services/playback-url
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
  },
}))
const isWarm = vi.fn()
const startWarm = vi.fn()
vi.mock('@streaming/services/edge-warm', () => ({
  edgeWarmService: { isWarm, startWarm },
}))

const { mintPlaybackUrl } = await import(
  '@streaming/services/streaming/playback-url'
)

beforeEach(() => {
  isWarm.mockReset()
  startWarm.mockReset()
})

describe('mintPlaybackUrl', () => {
  it('returns the full URL for a warm mp4 without starting a warm', async () => {
    isWarm.mockResolvedValue(true)
    const url = await mintPlaybackUrl({ id: '9.sun.sub', format: 'mp4' })
    expect(url).toMatch(/^\/api\/stream\/9\.sun\.sub\/\d+\/[0-9a-f]{64}\/full$/)
    expect(startWarm).not.toHaveBeenCalled()
  })

  it('returns the direct URL and starts a warm for a cold mp4', async () => {
    isWarm.mockResolvedValue(false)
    const url = await mintPlaybackUrl({ id: '9.sun.sub', format: 'mp4' })
    expect(url).toMatch(/^\/api\/stream\/9\.sun\.sub\/\d+\/[0-9a-f]{64}$/)
    expect(startWarm).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceId: '9.sun.sub',
        path: expect.stringMatching(/\/full$/),
      })
    )
  })

  it('leaves HLS untouched', async () => {
    const url = await mintPlaybackUrl({ id: '9.sun.sub', format: 'hls' })
    expect(url).toMatch(/^\/api\/stream\/9\.sun\.sub\/\d+\/[0-9a-f]{64}$/)
    expect(isWarm).not.toHaveBeenCalled()
    expect(startWarm).not.toHaveBeenCalled()
  })
})
