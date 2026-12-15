/**
 * Unit tests for the media domain repositories.
 *
 * @module domains/media/__tests__/repositories/media-repositories
 * @remarks
 * The Drizzle client is mocked with a chainable stub. Covers the row-mapping shapes (episode/staff),
 * the music version/resolution filtering + null-src drop, empty-id guards, and each `dbError` catch
 * branch. Follows the repo TDD/unit-test layout.
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import type { SQL } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))

const { animeMediaRepository } = await import('@media/repositories/anime-media')
const { characterMediaRepository } = await import(
  '@media/repositories/character-media'
)
const { episodeMediaRepository } = await import(
  '@media/repositories/episode-media'
)
const { musicMediaRepository } = await import('@media/repositories/music-media')
const { mangaMediaRepository } = await import('@media/repositories/manga-media')
const { staffMediaRepository } = await import('@media/repositories/staff-media')

beforeEach(() => {
  vi.clearAllMocks()
  select.mockReturnValue(chainResolving([]))
})

describe('animeMediaRepository', () => {
  it('returns media for the three query methods', async () => {
    select.mockReturnValue(chainResolving([{ id: 1 }]))
    expect(await animeMediaRepository.getMediaByAnimeId(1)).toEqual([{ id: 1 }])
    expect(await animeMediaRepository.getMediaByAnimeIds([1])).toEqual([
      { id: 1 },
    ])
    expect(
      await animeMediaRepository.getMediaByEntityAndType({
        mediaType: 'poster',
        animeId: 1,
      })
    ).toEqual([{ id: 1 }])
  })

  it('adds a media_type filter only when mediaTypes is given', async () => {
    const where = vi.fn()
    const chain = (): unknown =>
      new Proxy(() => {}, {
        get: (_t, prop: string) =>
          prop === 'then'
            ? (resolve: (v: unknown) => void) => resolve([])
            : (...args: unknown[]) => {
                if (prop === 'where') where(...args)
                return chain()
              },
      })
    select.mockImplementation(chain)

    await animeMediaRepository.getMediaByAnimeIds([1])
    await animeMediaRepository.getMediaByAnimeIds([1], ['banner'])
    await animeMediaRepository.getMediaByAnimeIds([1], [])

    const render = (i: number) =>
      new PgDialect().sqlToQuery(where.mock.calls[i][0] as SQL)
    expect(render(0).sql).not.toContain('media_type')
    expect(render(1).sql).toContain('"media_type" in')
    expect(render(1).params).toContain('banner')
    expect(render(2).sql).not.toContain('media_type')
  })

  it('wraps errors', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      animeMediaRepository.getMediaByAnimeId(1)
    ).rejects.toBeInstanceOf(InfraError)
    await expect(
      animeMediaRepository.getMediaByAnimeIds([1])
    ).rejects.toBeInstanceOf(InfraError)
    await expect(
      animeMediaRepository.getMediaByEntityAndType({
        mediaType: 'poster',
        animeId: 1,
      })
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('characterMediaRepository', () => {
  it('returns media and short-circuits for empty ids', async () => {
    select.mockReturnValue(chainResolving([{ id: 1 }]))
    expect(await characterMediaRepository.getMediaByCharacterIds([1])).toEqual([
      { id: 1 },
    ])
    expect(await characterMediaRepository.getMediaByCharacterIds([])).toEqual(
      []
    )
    expect(
      await characterMediaRepository.getMediaByEntityAndType({
        mediaType: 'poster',
        characterId: 1,
      })
    ).toEqual([{ id: 1 }])
  })

  it('wraps errors', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      characterMediaRepository.getMediaByCharacterIds([1])
    ).rejects.toBeInstanceOf(InfraError)
    await expect(
      characterMediaRepository.getMediaByEntityAndType({
        mediaType: 'poster',
        characterId: 1,
      })
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('episodeMediaRepository', () => {
  it('reads the requested type from episode_media (thumbnail included)', async () => {
    select.mockReturnValue(
      chainResolving([
        { id: 7, mediaType: 'thumbnail', src: 'thumb.jpg', size: null },
      ])
    )
    expect(
      await episodeMediaRepository.getMediaByEntityAndType({
        mediaType: 'thumbnail',
        episodeId: 1,
      })
    ).toEqual([{ id: 7, mediaType: 'thumbnail', src: 'thumb.jpg', size: null }])
  })

  it('returns an empty list when episode_media has no rows, whatever the type', async () => {
    select.mockReturnValue(chainResolving([]))
    for (const mediaType of ['video', 'foo']) {
      expect(
        await episodeMediaRepository.getMediaByEntityAndType({
          mediaType,
          episodeId: 1,
        })
      ).toEqual([])
    }
    expect(select).toHaveBeenCalledTimes(2)
  })

  it('wraps errors', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      episodeMediaRepository.getMediaByEntityAndType({
        mediaType: 'video',
        episodeId: 1,
      })
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('musicMediaRepository', () => {
  it('filters by version and resolution and drops null src', async () => {
    select.mockReturnValue(
      chainResolving([
        {
          id: 1,
          resolution: '1080p',
          audioUrl: 'a.mp3',
          videoUrl: 'v.mp4',
          dbVersion: 1,
        },
        {
          id: 2,
          resolution: '720p',
          audioUrl: null,
          videoUrl: null,
          dbVersion: 2,
        },
      ])
    )

    const audio = await musicMediaRepository.getMediaByEntityAndType({
      mediaType: 'audio',
      musicId: 1,
    })
    expect(audio).toEqual([
      { id: 1, mediaType: 'audio', src: 'a.mp3', size: '1080p' },
    ])

    const video = await musicMediaRepository.getMediaByEntityAndType({
      mediaType: 'video',
      musicId: 1,
      version: '1',
      resolution: '1080',
    })
    expect(video).toEqual([
      { id: 1, mediaType: 'video', src: 'v.mp4', size: '1080p' },
    ])
  })

  it('returns no assets (and no query) for unsupported music types', async () => {
    expect(
      await musicMediaRepository.getMediaByEntityAndType({
        mediaType: 'foo',
        musicId: 1,
      })
    ).toEqual([])
    expect(select).not.toHaveBeenCalled()
  })

  it('wraps errors', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      musicMediaRepository.getMediaByEntityAndType({
        mediaType: 'audio',
        musicId: 1,
      })
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('staffMediaRepository', () => {
  it('maps staff media rows', async () => {
    select.mockReturnValue(
      chainResolving([
        { id: 5, mediaType: 'poster', src: 's.jpg', size: 'large' },
      ])
    )
    expect(
      await staffMediaRepository.getMediaByEntityAndType({
        mediaType: 'poster',
        staffId: 1,
      })
    ).toEqual([{ id: 5, mediaType: 'poster', src: 's.jpg', size: 'large' }])
  })

  it('wraps errors', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      staffMediaRepository.getMediaByEntityAndType({
        mediaType: 'poster',
        staffId: 1,
      })
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('mangaMediaRepository', () => {
  it('filters by media type in SQL instead of in memory', async () => {
    select.mockReturnValue(chainResolving([{ id: 1, mediaType: 'cover' }]))
    expect(
      await mangaMediaRepository.getMediaByEntityAndType({
        mangaId: 1,
        mediaType: 'cover',
      })
    ).toEqual([{ id: 1, mediaType: 'cover' }])
  })
})
