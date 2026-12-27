/**
 * "Next season": the sequel that follows when the queue ran out.
 *
 * @module domains/user/__tests__/services/queue-next
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const m = vi.hoisted(() => ({
  anime: vi.fn(),
  manga: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
}))
vi.mock('@anime/repositories/anime-sequel', () => ({
  animeSequelRepository: { getDirectSequel: m.anime },
}))
vi.mock('@manga/repositories/manga-sequel', () => ({
  mangaSequelRepository: { getDirectSequel: m.manga },
}))
vi.mock('@lib/cache', () => ({ cacheGet: m.get, cacheSet: m.set }))

import { queueNextService } from '@user/services/queue-next'

beforeEach(() => {
  vi.clearAllMocks()
  m.get.mockResolvedValue(null)
})

describe('queueNextService', () => {
  it('answers the sequel of an anime, id and title only, and caches it', async () => {
    m.anime.mockResolvedValue({
      malId: 25777,
      title: 'S2',
      episodeId: 900,
      episodeTitle: 'Episode One',
      extra: 1,
    })
    const answer = {
      malId: 25777,
      title: 'S2',
      artworkUrl: '/media/anime/25777/poster/large?source=myanimelist&r=2',
      episodeTitle: 'Episode One',
      episodeImageUrl: '/media/episode/900/thumbnail?r=2',
    }
    await expect(queueNextService.forAnime(16498)).resolves.toEqual(answer)
    expect(m.set).toHaveBeenCalledWith(
      'queue:next:v3:anime:16498',
      { value: answer },
      { ttlSeconds: 300 }
    )
  })

  it('answers the sequel of a manga', async () => {
    m.manga.mockResolvedValue({ malId: 3, title: 'Berserk 2' })
    await expect(queueNextService.forManga(2)).resolves.toEqual({
      malId: 3,
      title: 'Berserk 2',
      artworkUrl: '/media/manga/3/cover/large?r=2',
    })
    expect(m.set.mock.calls[0]?.[0]).toBe('queue:next:v3:manga:2')
  })

  it('answers null, and remembers it, when nothing continues the title', async () => {
    m.anime.mockResolvedValue(null)
    await expect(queueNextService.forAnime(1)).resolves.toBeNull()
    expect(m.set).toHaveBeenCalledWith(
      'queue:next:v3:anime:1',
      { value: null },
      { ttlSeconds: 300 }
    )
  })

  it('serves a hit without asking the database', async () => {
    m.get.mockResolvedValue({ value: null })
    await expect(queueNextService.forAnime(1)).resolves.toBeNull()
    expect(m.anime).not.toHaveBeenCalled()
  })
})
