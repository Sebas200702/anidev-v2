/**
 * Unit tests for the top result card view builder.
 *
 * @module domains/search/__tests__/components/search-top-result
 */
import { describe, expect, it } from 'vitest'
import { buildTopResultView } from '@search/components/search-top-result/view'

const anime = {
  malId: 52991,
  title: 'Sousou no Frieren',
  titleEnglish: 'Frieren: Beyond Journey’s End',
  imageUrl: '/media/anime/52991/poster/large',
  smallImageUrl: '/media/anime/52991/poster/small',
  altImageText: 'Frieren',
  score: 9.24,
  type: 'TV',
  status: 'Finished Airing',
  year: 2023,
  season: 'fall',
  episodes: 28,
  rank: 1,
  studio: 'Madhouse',
}

describe('buildTopResultView', () => {
  it('builds an anime card from the card and its preview', () => {
    const view = buildTopResultView(
      {
        type: 'anime',
        card: anime,
        preview: {
          type: 'anime',
          imageUrl: '/media/anime/52991/poster/large',
          synopsis: 'During their decade-long quest…',
          genres: ['Adventure', 'Drama'],
          titleJapanese: '葬送のフリーレン',
          duration: '24 min per ep',
          airedFrom: '2023-09-29',
          airedTo: '2024-03-22',
          broadcastDay: null,
          source: 'Manga',
          rating: 'PG-13',
          scoredBy: 952000,
        },
      },
      'Top match',
      'Anime · best match'
    )
    expect(view).toMatchObject({
      label: 'Top match',
      title: 'Sousou no Frieren',
      titleEnglish: 'Frieren: Beyond Journey’s End',
      titleJapanese: '葬送のフリーレン',
      href: '/anime/52991/sousou-no-frieren',
      shape: 'poster',
      synopsis: 'During their decade-long quest…',
      tags: ['Adventure', 'Drama'],
      metric: { isScore: true },
      actions: [{ label: 'Open' }, { label: 'Characters' }],
    })
    expect(view?.facts.length).toBeGreaterThan(0)
    expect(view?.backdropUrl).toBe('/media/anime/52991/poster/large')
  })

  it('still builds a card without preview extras', () => {
    const view = buildTopResultView({ type: 'anime', card: anime }, 'x', 'y')
    expect(view?.title).toBeTruthy()
    expect(view?.context).toBeUndefined()
  })

  it('links a magazine to its manga list', () => {
    const view = buildTopResultView(
      {
        type: 'magazines',
        card: { malId: 11, name: 'LaLa', works: 265, imageUrl: null },
      },
      'Top match',
      'Magazine'
    )
    expect(view?.actions.at(-1)?.href).toBe('/search/manga/magazine-11')
  })

  it('returns undefined for an unreadable card', () => {
    expect(
      buildTopResultView({ type: 'anime', card: {} }, 'x', 'y')
    ).toBeUndefined()
  })
})
