/**
 * Tests for the system-playlist track queries: playable filter and error
 * wrapping. Drizzle client mocked.
 *
 * @module domains/music/__tests__/repositories/system-playlist-tracks
 */
import { describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))

const { musicResolution } = await import('@db/schemas/music')
const { systemPlaylistTracksRepository, playableTrackFilter } = await import(
  '@music/repositories/system-playlist-tracks'
)

describe('system-playlist-tracks repository', () => {
  it('only lists tracks that have a music_resolution row', () => {
    const { chain, calls } = chainRecording([])
    select.mockReturnValueOnce(chain)
    playableTrackFilter()
    expect(select).toHaveBeenCalled()
    expect(calls.innerJoin?.[0]).toBe(musicResolution)
  })

  it('maps rows to ordered music ids', async () => {
    select.mockReturnValue(chainResolving([{ id: 9 }, { id: 3 }]))
    await expect(
      systemPlaylistTracksRepository.findPopularTracks(50)
    ).resolves.toEqual([9, 3])
  })

  it('wraps database failures in InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      systemPlaylistTracksRepository.findPopularTracks(50)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
