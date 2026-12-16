/**
 * Unit tests for the About page hero stats.
 *
 * @module shared/__tests__/components/about-stats
 */
import { describe, expect, it } from 'vitest'
import { buildAboutStats } from '@components/about/stats'

describe('buildAboutStats', () => {
  it('formats each catalog with a thousands separator and a plus, linking to it', () => {
    expect(
      buildAboutStats({
        anime: 30_800,
        manga: 70_800,
        music: 29_000,
        character: 311_000,
      })
    ).toEqual([
      { value: '30,800+', label: 'Anime', href: '/search/anime' },
      { value: '70,800+', label: 'Manga', href: '/search/manga' },
      { value: '29,000+', label: 'Songs', href: '/search/music' },
      { value: '311,000+', label: 'Characters', href: '/search/characters' },
    ])
  })

  it('drops empty catalogs instead of advertising zero', () => {
    const stats = buildAboutStats({
      anime: 5,
      manga: 0,
      music: 0,
      character: 0,
    })
    expect(stats).toEqual([
      { value: '5+', label: 'Anime', href: '/search/anime' },
    ])
    expect(
      buildAboutStats({ anime: 0, manga: 0, music: 0, character: 0 })
    ).toEqual([])
  })
})
