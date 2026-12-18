import { describe, expect, it } from 'vitest'
import { buildEntityMeta } from '@seo/utils/tab-meta'

const base = {
  section: 'anime',
  id: 1,
  name: 'Cowboy Bebop',
  description: 'A bounty hunter crew drifts through space.',
  href: '/anime/1/cowboy-bebop',
} as const

describe('buildEntityMeta', () => {
  it('overview: type-context title, base description, entity card', () => {
    expect(buildEntityMeta(base)).toEqual({
      title: 'Cowboy Bebop (Anime) - AniDev',
      description: 'A bounty hunter crew drifts through space.',
      imageUrl: '/og/anime/1.png',
      imageAlt: 'Cowboy Bebop - Anime on AniDev',
      url: '/anime/1/cowboy-bebop',
      ogType: 'video.tv_show',
    })
  })

  it('tab: own title, tab sentence + base description, tab card and canonical', () => {
    const meta = buildEntityMeta({
      ...base,
      tab: 'characters',
      href: '/anime/1/cowboy-bebop/characters',
    })
    expect(meta.title).toBe('Cowboy Bebop Characters & Voice Actors - AniDev')
    expect(meta.description).toBe(
      'Explore the characters & voice actors of Cowboy Bebop on AniDev. A bounty hunter crew drifts through space.'
    )
    expect(meta.imageUrl).toBe('/og/anime/1/characters.png')
    expect(meta.imageAlt).toBe(
      'Cowboy Bebop - Characters & Voice Actors on AniDev'
    )
    expect(meta.url).toBe('/anime/1/cowboy-bebop/characters')
  })

  it('og:type defaults per section and can be overridden', () => {
    expect(buildEntityMeta({ ...base, section: 'manga' }).ogType).toBe('book')
    expect(buildEntityMeta({ ...base, section: 'staff' }).ogType).toBe(
      'profile'
    )
    expect(buildEntityMeta({ ...base, section: 'studio' }).ogType).toBe(
      'website'
    )
    expect(buildEntityMeta({ ...base, ogType: 'video.movie' }).ogType).toBe(
      'video.movie'
    )
  })

  it('tab description stays within the limit', () => {
    const meta = buildEntityMeta({
      ...base,
      tab: 'characters',
      description: 'word '.repeat(100),
    })
    expect(meta.description.length).toBeLessThanOrEqual(155)
  })

  it('overview tab id behaves as the bare entity', () => {
    expect(buildEntityMeta({ ...base, tab: 'overview' }).imageUrl).toBe(
      '/og/anime/1.png'
    )
  })
})
