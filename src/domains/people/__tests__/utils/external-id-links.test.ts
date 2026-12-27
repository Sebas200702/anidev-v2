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
