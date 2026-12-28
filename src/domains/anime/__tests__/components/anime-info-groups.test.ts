import { describe, expect, it } from 'vitest'
import { buildAnimeInfoGroups } from '@anime/components/anime-info-aside/groups'
import { animeFullFixture } from '@anime/fixtures'

const full = {
  ...animeFullFixture,
  members: 1561383,
  scoredBy: 963621,
  popularityRank: 95,
  favorites: 95373,
}

const text = (groups: ReturnType<typeof buildAnimeInfoGroups>) =>
  JSON.stringify(groups)

describe('buildAnimeInfoGroups', () => {
  it('follows the board order', () => {
    const groups = buildAnimeInfoGroups(full, {
      sourceMangaHref: '/manga/126287/sousou',
    })
    expect(groups.map(({ title }) => title)).toEqual([
      'Audience',
      'Based on',
      'Details',
      'Made by',
      undefined,
    ])
  })

  it('counts the audience', () => {
    const out = text(buildAnimeInfoGroups(full))
    for (const value of ['1,561,383', '963,621', '#95', '95,373']) {
      expect(out).toContain(value)
    }
  })

  it('separates a long popularity rank', () => {
    const groups = buildAnimeInfoGroups({ ...full, popularityRank: 25109 })
    expect(text(groups)).toContain('#25,109')
  })

  it('draws the source manga as a card with its cover', () => {
    const [, based] = buildAnimeInfoGroups(full, {
      sourceMangaHref: '/manga/126287/sousou',
    })
    expect(based?.blocks[0]).toMatchObject({
      kind: 'cards',
      cards: [{ href: '/manga/126287/sousou', title: full.title }],
    })
    expect(text([based as never])).toContain('/media/manga/126287/cover/small')
  })

  it('keeps the source as a fact without a manga page', () => {
    const groups = buildAnimeInfoGroups({ ...full, source: 'Original' })
    expect(groups.map(({ title }) => title)).not.toContain('Based on')
    expect(text(groups)).toContain('{"label":"Source","value":"Original"}')
  })

  it('links studios, producers, licensors and tags', () => {
    const out = text(buildAnimeInfoGroups(full))
    expect(out).toContain('/studio/14/sunrise')
    expect(out).toContain('/studio/23/bandai-visual')
    expect(out).toContain('/studio/102/funimation')
    expect(out).toContain('/search/anime/genre-')
  })

  it('leaves no group behind without data', () => {
    const groups = buildAnimeInfoGroups({
      ...full,
      members: 0,
      scoredBy: 0,
      popularityRank: null,
      favorites: 0,
      producers: [],
      genres: [],
      themes: [],
      demographics: [],
    })
    expect(groups.map(({ title }) => title)).toEqual(['Details'])
  })
})
