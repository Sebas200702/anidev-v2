/**
 * Unit tests for `sceneFrameLabRepository.listEpisodeHashes` (S28 lab).
 *
 * @module domains/search/__tests__/repositories/scene-frame-episode-hashes
 */
import { InfraError } from '@shared/errors/app-error'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))

const { sceneFrameLabRepository } = await import(
  '@search/repositories/scene-frame'
)

describe('sceneFrameLabRepository.listEpisodeHashes', () => {
  it('maps signed bigint text to unsigned zero-padded hex', async () => {
    execute.mockResolvedValueOnce({
      rows: [
        { pts_ms: 0, phash: '-1', dhash: '1' },
        { pts_ms: '333', phash: '-9223372036854775808', dhash: '0' },
      ],
    })
    expect(await sceneFrameLabRepository.listEpisodeHashes(1, 2)).toEqual([
      { ptsMs: 0, phash: 'ffffffffffffffff', dhash: '0000000000000001' },
      { ptsMs: 333, phash: '8000000000000000', dhash: '0000000000000000' },
    ])
  })

  it('wraps database failures as InfraError', async () => {
    execute.mockRejectedValueOnce(new Error('down'))
    await expect(
      sceneFrameLabRepository.listEpisodeHashes(1, 1)
    ).rejects.toBeInstanceOf(InfraError)
  })

  it('lists indexed anime with their episodes', async () => {
    execute.mockResolvedValueOnce({
      rows: [{ anime_id: 1, title: 'Cowboy Bebop', episodes: [1, 2] }],
    })
    expect(await sceneFrameLabRepository.listIndexedAnime(5)).toEqual([
      { animeId: 1, title: 'Cowboy Bebop', episodes: [1, 2] },
    ])
  })
})

describe('sceneFrameLabRepository.findIndexedEpisode', () => {
  it('returns the entry when the episode has rows', async () => {
    execute.mockResolvedValueOnce({ rows: [{ title: 'Gintama' }] })
    expect(await sceneFrameLabRepository.findIndexedEpisode(38000, 5)).toEqual({
      animeId: 38000,
      title: 'Gintama',
      episodes: [5],
    })
  })

  it('returns null when there are no rows', async () => {
    execute.mockResolvedValueOnce({ rows: [] })
    expect(
      await sceneFrameLabRepository.findIndexedEpisode(999999, 1)
    ).toBeNull()
  })

  it('wraps database failures as InfraError', async () => {
    execute.mockRejectedValueOnce(new Error('down'))
    await expect(
      sceneFrameLabRepository.findIndexedEpisode(1, 1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
