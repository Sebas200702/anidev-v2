/**
 * Tests for {@link musicPlayService}: existence check, dedupe window,
 * persistence. Repositories and Redis mocked, no DB.
 *
 * @module domains/music/__tests__/services/music-play-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MusicNotFoundError } from '@music/errors'
import { PLAY_DEDUPE_WINDOW_SECONDS } from '@music/play-constants'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const mocks = vi.hoisted(() => ({
  getMusicById: vi.fn(),
  recordPlay: vi.fn(),
  set: vi.fn(),
}))
vi.mock('@music/repositories/music', () => ({
  musicRepository: { getMusicById: mocks.getMusicById },
}))
vi.mock('@music/repositories/music-play', () => ({
  musicPlayRepository: { recordPlay: mocks.recordPlay },
}))
vi.mock('@lib/cache/client', () => ({ redis: { set: mocks.set } }))

const { musicPlayService } = await import('@music/services/music-play')
const play = {
  musicId: 5,
  userId: 'u1',
  ip: '9.9.9.9',
  source: 'full',
} as const

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getMusicById.mockResolvedValue({ id: 5 })
  mocks.set.mockResolvedValue('OK')
})

describe('musicPlayService.record', () => {
  it('persists a play', async () => {
    await musicPlayService.record(play)
    expect(mocks.recordPlay).toHaveBeenCalledWith({
      musicId: 5,
      userId: 'u1',
      source: 'full',
    })
  })

  it('throws MusicNotFoundError for a missing track and records nothing', async () => {
    mocks.getMusicById.mockResolvedValue(undefined)
    await expect(musicPlayService.record(play)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
    expect(mocks.recordPlay).not.toHaveBeenCalled()
  })

  it('claims the dedupe key for the user inside the window', async () => {
    await musicPlayService.record(play)
    expect(mocks.set).toHaveBeenCalledWith(
      expect.stringContaining('u1'),
      '1',
      'EX',
      PLAY_DEDUPE_WINDOW_SECONDS,
      'NX'
    )
  })

  it('keys anonymous plays by IP', async () => {
    await musicPlayService.record({ ...play, userId: null })
    expect(mocks.set).toHaveBeenCalledWith(
      expect.stringContaining('9.9.9.9'),
      '1',
      'EX',
      expect.any(Number),
      'NX'
    )
  })

  it('skips a repeat of the same track inside the window', async () => {
    mocks.set.mockResolvedValue(null)
    await musicPlayService.record(play)
    expect(mocks.recordPlay).not.toHaveBeenCalled()
  })

  it('still records when Redis is down (fail-open)', async () => {
    mocks.set.mockRejectedValue(new Error('redis down'))
    await musicPlayService.record(play)
    expect(mocks.recordPlay).toHaveBeenCalledTimes(1)
  })
})
