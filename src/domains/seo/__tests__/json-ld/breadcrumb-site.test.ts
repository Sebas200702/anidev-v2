import { describe, expect, it } from 'vitest'
import {
  buildBreadcrumbJsonLd,
  buildEntityBreadcrumb,
  buildSiteJsonLd,
  buildWebSiteJsonLd,
} from '@seo/utils/json-ld'

describe('buildBreadcrumbJsonLd', () => {
  it('numbers the crumbs from 1 with absolute item URLs', () => {
    expect(
      buildBreadcrumbJsonLd({
        baseUrl: 'https://anidev.app',
        items: [
          { name: 'Home', path: '/' },
          { name: 'Anime', path: '/search/anime' },
        ],
      })
    ).toEqual({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: 'https://anidev.app/',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Anime',
          item: 'https://anidev.app/search/anime',
        },
      ],
    })
  })
})

describe('buildEntityBreadcrumb', () => {
  const entity = { name: 'Cowboy Bebop', path: '/anime/1/cowboy-bebop' }

  it('is Home > Section > Entity for the overview', () => {
    const node = buildEntityBreadcrumb({
      baseUrl: 'https://anidev.app',
      section: 'anime',
      entity,
    })
    const list = node.itemListElement as { position: number; name: string }[]
    expect(list.map((i) => [i.position, i.name])).toEqual([
      [1, 'Home'],
      [2, 'Anime'],
      [3, 'Cowboy Bebop'],
    ])
  })

  it('appends the tab as the last crumb', () => {
    const node = buildEntityBreadcrumb({
      baseUrl: 'https://anidev.app',
      section: 'anime',
      entity,
      tab: { name: 'Characters', path: '/anime/1/cowboy-bebop/characters' },
    })
    const list = node.itemListElement as {
      position: number
      name: string
      item: string
    }[]
    expect(list).toHaveLength(4)
    expect(list[3]).toMatchObject({
      position: 4,
      name: 'Characters',
      item: 'https://anidev.app/anime/1/cowboy-bebop/characters',
    })
    expect(list[1].item).toBe('https://anidev.app/search/anime')
  })
})

describe('buildWebSiteJsonLd', () => {
  it('declares the sitelinks search box on the real search URL pattern', () => {
    expect(
      buildWebSiteJsonLd({ baseUrl: 'https://anidev.app', name: 'AniDev' })
    ).toEqual({
      '@type': 'WebSite',
      name: 'AniDev',
      url: 'https://anidev.app/',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: 'https://anidev.app/search/all/q-{search_term_string}',
        },
        'query-input': 'required name=search_term_string',
      },
    })
  })
})

describe('buildSiteJsonLd', () => {
  const [site, organization] = buildSiteJsonLd('https://anidev.app')

  it('adds the brand aliases to the WebSite node', () => {
    expect(site).toEqual({
      ...buildWebSiteJsonLd({ baseUrl: 'https://anidev.app', name: 'AniDev' }),
      alternateName: ['AniDev App', 'anidev.app'],
    })
  })

  it('declares the site Organization', () => {
    expect(organization).toEqual({
      '@type': 'Organization',
      name: 'AniDev',
      alternateName: ['AniDev App', 'anidev.app'],
      url: 'https://anidev.app/',
      logo: 'https://anidev.app/favicon.svg',
      sameAs: ['https://github.com/Sebas200702/anidev-v2'],
    })
  })
})
