/**
 * Unit tests for the reads behind the song page: the anime a theme belongs to
 * and the play count. The Drizzle client is mocked.
 *
 * @module domains/music/__tests__/repositories/music-page-repositories
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))

const { animeMusicRepository } = await import('@music/repositories/anime-music')
const { musicPlayRepository } = await import('@music/repositories/music-play')

const frieren = {
  malId: 52991,
  title: 'Sousou no Frieren',
  titleJapanese: '葬送のフリーレン',
  type: 'TV',
  episodeCount: 28,
  year: 2023,
  season: 'fall',
  sequence: 1,
  episodes: '2-28',
}

beforeEach(() => vi.clearAllMocks())

describe('animeMusicRepository.findAnimeByMusicId', () => {
  it('returns the anime a theme belongs to with its sequence and episodes', async () => {
    const { chain, calls } = chainRecording([frieren])
    select.mockReturnValue(chain)
    expect(await animeMusicRepository.findAnimeByMusicId(12476)).toEqual([
      frieren,
    ])
    expect(Object.keys(select.mock.calls[0][0])).toEqual([
      'malId',
      'title',
      'titleJapanese',
      'type',
      'episodeCount',
      'year',
      'season',
      'sequence',
      'episodes',
    ])
    expect(calls.orderBy).toBeDefined()
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      animeMusicRepository.findAnimeByMusicId(1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('musicPlayRepository.countPlays', () => {
  it('counts the full plays of a song', async () => {
    select.mockReturnValue(chainRecording([{ total: 41 }]).chain)
    expect(await musicPlayRepository.countPlays(12476)).toBe(41)
  })

  it('counts zero when nothing was played', async () => {
    select.mockReturnValue(chainRecording([]).chain)
    expect(await musicPlayRepository.countPlays(12476)).toBe(0)
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(musicPlayRepository.countPlays(1)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})
