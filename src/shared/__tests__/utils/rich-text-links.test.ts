import { describe, expect, it } from 'vitest'
import {
  collectLinkRefs,
  linkRefKey,
  localizeLinks,
  parseEntityLinkRef,
  parseRichText,
} from '@utils/rich-text'

describe('parseEntityLinkRef', () => {
  it.each([
    ['https://anilist.co/character/90108', 'anilist', 'character', 90108],
    ['https://anilist.co/anime/21/ONE-PIECE', 'anilist', 'anime', 21],
    ['http://www.anilist.co/manga/30002/', 'anilist', 'manga', 30002],
    [
      'https://anilist.co/staff/95269/Mamoru-Miyano?x=1#y',
      'anilist',
      'staff',
      95269,
    ],
    ['https://myanimelist.net/character/422/Guts', 'mal', 'character', 422],
    ['https://myanimelist.net/anime/1/Cowboy_Bebop', 'mal', 'anime', 1],
    ['https://myanimelist.net/manga/2', 'mal', 'manga', 2],
    ['https://myanimelist.net/people/65/Mamoru_Miyano', 'mal', 'staff', 65],
    ['https://MyAnimeList.net/anime/5114/x/reviews', 'mal', 'anime', 5114],
    ['https://kitsu.app/anime/1', 'kitsu', 'anime', 1],
    ['https://kitsu.io/manga/1234/', 'kitsu', 'manga', 1234],
    [
      'https://www.animenewsnetwork.com/encyclopedia/anime.php?id=13',
      'ann',
      'anime',
      13,
    ],
    [
      'https://www.animenewsnetwork.com/encyclopedia/anime.php?foo=1&id=13',
      'ann',
      'anime',
      13,
    ],
    ['https://www.themoviedb.org/tv/37854-one-piece', 'tmdb', 'anime', 37854],
    ['https://www.themoviedb.org/tv/37854/season/1', 'tmdb', 'anime', 37854],
    ['https://thetvdb.com/dereferrer/series/81797', 'tvdb', 'anime', 81797],
    ['https://thetvdb.com/?tab=series&id=81797', 'tvdb', 'anime', 81797],
    [
      'https://animethemes.moe/anime/Cowboy_Bebop',
      'animethemes',
      'anime',
      'cowboy_bebop',
    ],
    ['https://anidb.net/character/1234', 'anidb', 'character', 1234],
    ['https://anidb.net/ch1234', 'anidb', 'character', 1234],
    [
      'https://anidb.net/perl-bin/animedb.pl?show=character&charid=77',
      'anidb',
      'character',
      77,
    ],
  ])('recognizes %s', (url, provider, kind, id) => {
    expect(parseEntityLinkRef(url)).toEqual({ provider, kind, id })
  })

  it.each([
    'https://anilist.co/people/1',
    'https://kitsu.app/anime/cowboy-bebop',
    'https://www.themoviedb.org/movie/603',
    'https://thetvdb.com/series/cowboy-bebop',
    'https://animenewsnetwork.com/encyclopedia/manga.php?id=1',
    'https://anidb.net/anime/23',
    'https://en.wikipedia.org/wiki/Cowboy_Bebop',
    'https://www.youtube.com/watch?v=abc',
    'https://x.com/someone',
    'https://anilist.co/anime/abc',
    'https://anilist.co/anime/0',
    'https://anilist.co/anime/99999999999',
    'https://anilist.co/',
    'https://myanimelist.net/staff/1',
    'https://myanimelist.net/clubs.php?cid=1',
    'https://evil.example/anilist.co/anime/1',
    'https://anilist.co.evil.example/anime/1',
    'https://user@anilist.co/anime/1',
    'ftp://anilist.co/anime/1',
    '/anime/1/foo',
    'not a url',
  ])('ignores %s', (url) => {
    expect(parseEntityLinkRef(url)).toBeUndefined()
  })
})

describe('collectLinkRefs and localizeLinks', () => {
  const source =
    '[A](https://anilist.co/character/1) and [A again](https://anilist.co/character/1)\n\n[M](https://myanimelist.net/anime/5) [ext](https://example.com)'

  it('collects each distinct ref once', () => {
    expect(collectLinkRefs(parseRichText(source))).toEqual([
      { provider: 'anilist', kind: 'character', id: 1 },
      { provider: 'mal', kind: 'anime', id: 5 },
    ])
  })

  it('returns nothing for text without entity links', () => {
    expect(
      collectLinkRefs(parseRichText('plain **text** [x](https://a.test)'))
    ).toEqual([])
  })

  it('rewrites resolved links to internal hrefs and keeps the rest external', () => {
    const resolved = {
      [linkRefKey({ provider: 'anilist', kind: 'character', id: 1 })]:
        '/character/9/nendou',
    }
    const links = parseRichText(source)
      .flatMap((block) => localizeLinks(block, resolved).children)
      .filter((node) => node.type === 'link')
    expect(links.map((l) => [l.href, l.internal])).toEqual([
      ['/character/9/nendou', true],
      ['/character/9/nendou', true],
      ['https://myanimelist.net/anime/5', false],
      ['https://example.com/', false],
    ])
  })

  it('ignores a resolution that is not an internal path', () => {
    const resolved = {
      [linkRefKey({ provider: 'mal', kind: 'anime', id: 5 })]: 'javascript:1',
    }
    const [block] = parseRichText('[M](https://myanimelist.net/anime/5)')
    const [link] = localizeLinks(block, resolved).children
    expect(link).toMatchObject({
      href: 'https://myanimelist.net/anime/5',
      internal: false,
    })
  })
})
