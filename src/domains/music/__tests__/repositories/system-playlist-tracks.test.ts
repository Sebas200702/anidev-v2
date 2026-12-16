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

const rowsOf = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: index + 1 }))
/** Chains that resolve to the queued results, one per awaited query. */
const awaitedQueue = (results: unknown[]) => () => {
  const chain: unknown = new Proxy(() => {}, {
    get: (_target, prop) =>
      prop === 'then'
        ? (resolve: (value: unknown) => void) => resolve(results.shift())
        : () => chain,
    apply: () => chain,
  })
  return chain
}
const { POPULAR_MIN_PLAYED_TRACKS } = await import('@music/play-constants')
const { musicVersion } = await import('@db/schemas/music')
const { systemPlaylistTracksRepository, playableTrackFilter } = await import(
  '@music/repositories/system-playlist-tracks'
)

describe('system-playlist-tracks repository', () => {
  it('lists tracks that have a theme version (files resolve on demand)', () => {
    const { chain, calls } = chainRecording([])
    select.mockReturnValueOnce(chain)
    playableTrackFilter()
    expect(select).toHaveBeenCalled()
    expect(calls.from?.[0]).toBe(musicVersion)
    expect(calls.innerJoin).toBeUndefined()
  })

  it('maps rows to ordered music ids', async () => {
    select.mockReset()
    select.mockReturnValue(chainResolving(rowsOf(25)))
    await expect(
      systemPlaylistTracksRepository.findPopularTracks(50)
    ).resolves.toEqual(rowsOf(25).map((row) => row.id))
  })

  it('ranks popular by plays when enough tracks were played', async () => {
    const results = [rowsOf(POPULAR_MIN_PLAYED_TRACKS), [{ id: 999 }]]
    select.mockReset()
    select.mockImplementation(awaitedQueue(results))
    await expect(
      systemPlaylistTracksRepository.findPopularTracks(
        POPULAR_MIN_PLAYED_TRACKS
      )
    ).resolves.toEqual(rowsOf(POPULAR_MIN_PLAYED_TRACKS).map((r) => r.id))
    expect(results).toHaveLength(1) // the members ranking was never awaited
  })

  it('tops up a short play ranking from members, skipping played tracks', async () => {
    const played = rowsOf(POPULAR_MIN_PLAYED_TRACKS)
    const results = [
      played,
      [3, 100, 5, 101, 102, 103, 104, 105, 106].map((id) => ({ id })),
    ]
    select.mockReset()
    select.mockImplementation(awaitedQueue(results))
    const popular = await systemPlaylistTracksRepository.findPopularTracks(25)
    expect(popular).toEqual([
      ...played.map((row) => row.id),
      100,
      101,
      102,
      103,
      104,
    ])
    expect(results).toHaveLength(0)
  })

  it('falls back to the MAL members ranking when plays are too few', async () => {
    const results = [rowsOf(2), [{ id: 9 }, { id: 3 }]]
    select.mockReset()
    select.mockImplementation(awaitedQueue(results))
    await expect(
      systemPlaylistTracksRepository.findPopularTracks(50)
    ).resolves.toEqual([9, 3])
    expect(results).toHaveLength(0)
  })

  it('wraps database failures in InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      systemPlaylistTracksRepository.findPopularTracks(50)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
