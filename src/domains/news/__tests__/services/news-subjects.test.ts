import { beforeEach, describe, expect, it, vi } from 'vitest'
import { animeNotFound } from '@anime/errors'
import { InfraError } from '@shared/errors/app-error'

const m = vi.hoisted(() => ({
  anime: vi.fn(),
  media: vi.fn(),
  backdrop: vi.fn(),
  full: vi.fn(),
}))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails: m.anime },
}))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: m.full },
}))
vi.mock('@anime/services/anime-media', () => ({
  animeMediaService: { getMediaPage: m.media },
}))
vi.mock('@anime/services/anime-backdrop', () => ({
  animeBackdropService: { getBackdropUrl: m.backdrop },
}))
vi.mock('@manga/services/manga-detail', () => ({ mangaDetailsService: {} }))
vi.mock('@manga/services/manga-backdrop', () => ({ mangaBackdropService: {} }))
vi.mock('@music/services/music', () => ({ musicService: {} }))
vi.mock('@people/services/character', () => ({ characterService: {} }))
vi.mock('@people/services/person', () => ({ personService: {} }))
vi.mock('@producer/services/producer-details', () => ({
  producerDetailsService: {},
}))

import { newsSubjectService } from '@news/services/news-subjects'

const entity = { type: 'anime', id: 5, isMain: true } as const

describe('newsSubjectService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    m.anime.mockResolvedValue({ value: { title: 'Black Clover' } })
    m.backdrop.mockResolvedValue(undefined)
    m.full.mockResolvedValue({ value: { titles: [], producers: [] } })
  })

  it('names an entry, with our own cover and page', async () => {
    const subject = await newsSubjectService.get(entity)
    expect(subject).toMatchObject({
      name: 'Black Clover',
      href: '/anime/5/black-clover',
      artUrl: null,
    })
    expect(subject?.coverUrl).toMatch(/^\/media\/anime\/5\/poster/)
  })

  it('carries the other titles of the work', async () => {
    m.full.mockResolvedValue({
      value: {
        titles: [{ title: 'Black Clover (EN)', type: 'english' }],
        producers: [],
      },
    })
    await expect(newsSubjectService.get(entity)).resolves.toMatchObject({
      name: 'Black Clover',
      titleEnglish: 'Black Clover (EN)',
      titleJapanese: null,
    })
  })

  it('shows nothing for a hidden or missing entry', async () => {
    m.anime.mockRejectedValue(animeNotFound(5))
    await expect(newsSubjectService.get(entity)).resolves.toBeNull()
  })

  it('does not hide an outage', async () => {
    m.anime.mockRejectedValue(new InfraError('DATABASE_ERROR' as never, 'down'))
    await expect(newsSubjectService.get(entity)).rejects.toThrow('down')
  })

  it('takes the opening art and the inline images from the artwork', async () => {
    m.media.mockResolvedValue({
      value: {
        list: [
          { mediaType: 'poster', url: '/p' },
          { mediaType: 'background', url: '/b1' },
          { mediaType: 'background', url: '/b2' },
          { mediaType: 'background', url: '/b3' },
          { mediaType: 'background', url: '/b4' },
          { mediaType: 'banner', url: '/n1' },
        ],
      },
    })
    await expect(newsSubjectService.artwork(entity)).resolves.toEqual({
      hero: '/b1',
      inline: ['/b2', '/b3'],
    })
    await expect(newsSubjectService.artwork(null)).resolves.toEqual({
      hero: null,
      inline: [],
    })
  })
})
