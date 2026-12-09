/**
 * Tests for {@link animeRelatedService}.
 *
 * @module domains/anime/__tests__/services/anime-related-service
 * @remarks
 * Related works render as poster cards: the service keeps the relation order,
 * applies the parental floor and skips ids missing from the catalog.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity_id, size }: { entity_id: number; size: string }) =>
    `/media/anime/${entity_id}/poster/${size}`,
}))

const { getManyAnimeByMalIds } = vi.hoisted(() => ({
  getManyAnimeByMalIds: vi.fn(),
}))
vi.mock('@anime/repositories/anime', () => ({
  animeRepository: { getManyAnimeByMalIds },
}))

const { animeRelatedService } = await import('@anime/services/anime-related')

const row = (malId: number, title: string, rating: string | null = null) => ({
  malId,
  title,
  rating,
  score: 8,
  type: 'Movie',
  status: 'Finished Airing',
  year: 2001,
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('animeRelatedService.getRelatedCards', () => {
  it('maps rows to cards in the requested order', async () => {
    getManyAnimeByMalIds.mockResolvedValue([
      row(17205, 'Ein no Natsuyasumi'),
      row(5, 'Tengoku no Tobira'),
    ])

    const cards = await animeRelatedService.getRelatedCards([5, 17205])

    expect(cards.map(({ malId }) => malId)).toEqual([5, 17205])
    expect(cards[0]).toMatchObject({
      title: 'Tengoku no Tobira',
      imageUrl: '/media/anime/5/poster/large',
      smallImageUrl: '/media/anime/5/poster/small',
    })
  })

  it('drops adult-rated titles and ids missing from the catalog', async () => {
    getManyAnimeByMalIds.mockResolvedValue([
      row(5, 'Tengoku no Tobira'),
      row(9, 'Adult title', 'Rx - Hentai'),
    ])

    const cards = await animeRelatedService.getRelatedCards([5, 9, 404])

    expect(cards.map(({ malId }) => malId)).toEqual([5])
  })

  it('skips the query when there are no ids', async () => {
    expect(await animeRelatedService.getRelatedCards([])).toEqual([])
    expect(getManyAnimeByMalIds).not.toHaveBeenCalled()
  })
})
