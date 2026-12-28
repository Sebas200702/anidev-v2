import { beforeEach, describe, expect, it, vi } from 'vitest'
import { animeNotFound } from '@anime/errors'
import { InfraError } from '@shared/errors/app-error'

const m = vi.hoisted(() => ({
  anime: vi.fn(),
  media: vi.fn(),
  backdrop: vi.fn(),
  full: vi.fn(),
  studio: vi.fn(),
}))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails: m.anime },
}))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: m.full },
}))
vi.mock('@media/repositories/manga-media', () => ({ mangaMediaRepository: {} }))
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

vi.mock('@producer/services/producer-studio', () => ({
  producerStudioService: { getStudioPage: m.studio },
}))

vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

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

  it('prints the studio only, not a magazine that shares its id', async () => {
    const titled = (name: string) => ({ malId: 2, name, role: 'studio' })
    m.full.mockResolvedValue({
      value: {
        titles: [],
        producers: [titled('Young Animal'), titled('Kyoto Animation')],
      },
    })
    m.studio.mockResolvedValue({ value: { name: 'Kyoto Animation' } })
    const card = await newsSubjectService.getCard(entity)
    expect(card?.company).toBe('Kyoto Animation')
  })

  it('shows nothing for a hidden or missing entry', async () => {
    m.anime.mockRejectedValue(animeNotFound(5))
    await expect(newsSubjectService.get(entity)).resolves.toBeNull()
  })

  it('does not hide an outage', async () => {
    m.anime.mockRejectedValue(new InfraError('DATABASE_ERROR' as never, 'down'))
    await expect(newsSubjectService.get(entity)).rejects.toThrow('down')
  })

  const media = {
    value: {
      list: [
        { id: 1, mediaType: 'background', url: '/b1' },
        { id: 2, mediaType: 'banner', url: '/n1' },
        { id: 3, mediaType: 'video', url: '/v' },
      ],
    },
  }

  it('draws only the artwork the editor chose', async () => {
    m.media.mockResolvedValue(media)
    const art = (place: 'opening' | 'inline', mediaId: number) => ({
      type: 'artwork' as const,
      place,
      mediaId,
    })
    await expect(
      newsSubjectService.artwork(entity, [
        art('opening', 2),
        art('inline', 1),
        art('inline', 3),
        art('inline', 99),
      ])
    ).resolves.toEqual({ hero: '/n1', inline: ['/b1'] })
    await expect(newsSubjectService.artwork(entity, [])).resolves.toEqual({
      hero: null,
      inline: [],
    })
  })
})
