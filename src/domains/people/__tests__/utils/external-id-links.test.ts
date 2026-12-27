import { describe, expect, it } from 'vitest'
import { mergeLinks, toIdLinks } from '@people/utils/external-id-links'

const urls = (
  source: string,
  value: string,
  entity: Parameters<typeof toIdLinks>[1]
) => toIdLinks([{ source, value }], entity).map(({ url }) => url)

describe('toIdLinks', () => {
  it('builds the public page of each source for the entity', () => {
    expect(urls('imdb', 'nm0000123', 'staff')).toEqual([
      'https://www.imdb.com/name/nm0000123/',
    ])
    expect(urls('tmdb', '12', 'staff')).toEqual([
      'https://www.themoviedb.org/person/12',
    ])
    expect(urls('tmdb', '12', 'studio')).toEqual([
      'https://www.themoviedb.org/company/12',
    ])
    expect(urls('ann', '5', 'magazine')).toEqual([
      'https://www.animenewsnetwork.com/encyclopedia/manga.php?id=5',
    ])
    expect(urls('anidb', '7', 'character')).toEqual([
      'https://anidb.net/character/7',
    ])
    expect(urls('vndb', 's81', 'artist')).toEqual(['https://vndb.org/s81'])
    expect(urls('fandom', 'naruto:Sakura Haruno', 'character')).toEqual([
      'https://naruto.fandom.com/wiki/Sakura_Haruno',
    ])
    expect(urls('fandom', 'es.naruto:Sakura', 'character')).toEqual([
      'https://naruto.fandom.com/es/wiki/Sakura',
    ])
  })

  it('draws nothing for an unknown source or a value of another format', () => {
    expect(urls('csfd', '1', 'staff')).toEqual([])
    expect(urls('imdb', 'javascript:alert(1)', 'staff')).toEqual([])
    expect(urls('ann', '1&x=2', 'staff')).toEqual([])
    expect(urls('musicbrainz', '../x', 'staff')).toEqual([])
    expect(urls('fandom', 'evil.com/x:Page', 'character')).toEqual([])
    expect(urls('fandom', 'naruto:../Page', 'character')).toEqual([])
    expect(urls('spotify', 'short', 'artist')).toEqual([])
  })
})

describe('mergeLinks', () => {
  it('leaves out an id link to a site the stored links already have', () => {
    expect(
      mergeLinks(
        [{ site: 'IMDb', url: 'https://imdb.com/name/nm1/' }],
        [
          { site: 'IMDb', url: 'https://www.imdb.com/name/nm2/' },
          { site: 'AniDB', url: 'https://anidb.net/creator/2' },
        ]
      ).map(({ url }) => url)
    ).toEqual(['https://imdb.com/name/nm1/', 'https://anidb.net/creator/2'])
  })
})

describe('two ids of a one-per-person source', () => {
  const rows = (source: string, ...values: string[]) =>
    values.map((value) => ({ source, value }))
  const uuid = (end: string) => `00000000-0000-0000-0000-00000000000${end}`

  it('builds no link for that source', () => {
    for (const [source, a, b] of [
      ['anidb', '1', '2'],
      ['anilist', '1', '2'],
      ['ann', '1', '2'],
      ['bgm', '1', '2'],
      ['imdb', 'nm0000001', 'nm0000002'],
      ['tmdb', '1', '2'],
      ['vndb', 's1', 's2'],
      ['musicbrainz', uuid('a'), uuid('b')],
    ]) {
      expect(toIdLinks(rows(source, a, b), 'staff')).toEqual([])
    }
  })

  it('keeps one link for one id written twice', () => {
    const values = [uuid('a'), uuid('A')]
    expect(toIdLinks(rows('musicbrainz', ...values), 'staff')).toHaveLength(1)
    expect(toIdLinks(rows('ann', '5', 'junk'), 'staff')).toHaveLength(1)
  })

  it('keeps every id of the other sources', () => {
    const spotify = ['a', 'b'].map((end) => `${'0'.repeat(21)}${end}`)
    expect(toIdLinks(rows('discogs', '1', '2'), 'staff')).toHaveLength(2)
    expect(toIdLinks(rows('vgmdb', '1', '2'), 'staff')).toHaveLength(2)
    expect(toIdLinks(rows('spotify', ...spotify), 'staff')).toHaveLength(2)
    expect(
      toIdLinks(rows('fandom', 'naruto:A', 'naruto:B'), 'staff')
    ).toHaveLength(2)
  })

  it('still shows the stored link to that site', () => {
    const stored = [{ site: 'ANN', url: 'https://animenewsnetwork.com/x' }]
    expect(
      mergeLinks(stored, toIdLinks(rows('ann', '1', '2'), 'staff'))
    ).toEqual(stored)
  })
})
