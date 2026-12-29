/**
 * Song page relations: which failed lookups mark the request.
 *
 * @module domains/music/__tests__/utils/load-song-page
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hasLoadFailure } from '@lib/observability/load-failure'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import type { MusicDetails } from '@music/types'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

const m = vi.hoisted(() => ({
  findFirst: vi.fn(),
  getThemes: vi.fn(),
  getDetail: vi.fn(),
  getSongs: vi.fn(),
}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findFirstAnimeByMusicIds: m.findFirst },
}))
vi.mock('@music/services/anime-music', () => ({
  getMusicByAnimeId: m.getThemes,
}))
vi.mock('@music/services/artist-detail', () => ({
  artistDetailService: { getDetail: m.getDetail, getSongs: m.getSongs },
}))

const { loadSongRelations } = await import(
  '@music/utils/load-song-page/relations'
)

const details = { artist: [{ id: 4, name: 'Aimer' }] } as MusicDetails
const failed = () =>
  runWithRequestTiming(async () => {
    await loadSongRelations(1, details)
    return hasLoadFailure()
  })

beforeEach(() => {
  vi.resetAllMocks()
  m.findFirst.mockResolvedValue([{ malId: 1, title: 'Bebop' }])
  m.getThemes.mockResolvedValue({ value: [] })
  m.getDetail.mockResolvedValue({ value: { id: 4, name: 'Aimer' } })
  m.getSongs.mockResolvedValue({ value: { list: [], total: 0 } })
})

describe('loadSongRelations failures', () => {
  it('marks nothing when everything loads, even if empty', async () => {
    m.findFirst.mockResolvedValue([])

    await expect(failed()).resolves.toBe(false)
  })

  it.each(['findFirst', 'getThemes', 'getDetail', 'getSongs'] as const)(
    'marks the request when %s fails',
    async (name) => {
      m[name].mockRejectedValue(new Error('db'))

      await expect(failed()).resolves.toBe(true)
    }
  )

  it('does not mark a missing artist', async () => {
    m.getDetail.mockRejectedValue(
      new DomainError(ErrorCodes.ANIME_NOT_FOUND, 'gone')
    )

    await expect(failed()).resolves.toBe(false)
  })
})
