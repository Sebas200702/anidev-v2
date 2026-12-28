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

describe('buildTopResultView — character voice line', () => {
  const card = { malId: 40, name: 'Monkey D., Luffy', nameKanji: 'ルフィ' }
  const voice = (language: string, name: string, staffId: number) => ({
    language,
    name,
    staffId,
  })
  const build = (voiceCast?: ReturnType<typeof voice>[]) =>
    buildTopResultView(
      {
        type: 'characters',
        card,
        preview: voiceCast && {
          type: 'characters',
          imageUrl: '/c.jpg',
          appearances: [],
          voiceCast,
        },
      },
      'Top match',
      'Characters · best match'
    )

  it('lists the Japanese then the English voice of the preview', () => {
    const view = build([
      voice('English', 'Schemmel, Colleen', 2),
      voice('German', 'Lindner, Daniel', 3),
      voice('Japanese', 'Tanaka, Mayumi', 1),
    ])
    expect(view?.subtitle).toBe('CV Mayumi Tanaka · Colleen Schemmel (EN)')
  })

  it('names one person once across both languages', () => {
    const view = build([
      voice('Japanese', 'Tanaka, Mayumi', 1),
      voice('English', 'Tanaka, Mayumi', 1),
    ])
    expect(view?.subtitle).toBe('CV Mayumi Tanaka')
  })

  it.each([
    ['Japanese', 'Tanaka, Mayumi', 'CV Mayumi Tanaka'],
    ['English', 'Schemmel, Colleen', 'CV Colleen Schemmel (EN)'],
  ])('shows a lone %s voice', (language, name, line) => {
    expect(build([voice(language, name, 1)])?.subtitle).toBe(line)
  })

  it('falls back to the kanji without a preview or a listed voice', () => {
    expect(build()?.subtitle).toBe('ルフィ')
    expect(build([voice('German', 'Lindner, Daniel', 3)])?.subtitle).toBe(
      'ルフィ'
    )
  })
})
