import { describe, expect, it } from 'vitest'
import { buildAnimePageMeta } from '@anime/utils/page-meta'

const anime = {
  malId: 1,
  title: 'Cowboy Bebop',
  slug: 'cowboy-bebop',
  synopsis: 'No synopsis available.',
}

describe('buildAnimePageMeta', () => {
  it('overview: canonical is the bare URL, placeholder synopsis falls back', () => {
    const meta = buildAnimePageMeta({ anime, tab: 'overview' })
    expect(meta.url).toBe('/anime/1/cowboy-bebop')
    expect(meta.title).toBe('Cowboy Bebop (Anime) - AniDev')
    expect(meta.description).toContain('Watch Cowboy Bebop online')
    expect(meta.ogType).toBe('video.tv_show')
  })

  it('a tab canonicalizes to itself with its own title', () => {
    const meta = buildAnimePageMeta({ anime, tab: 'characters' })
    expect(meta.url).toBe('/anime/1/cowboy-bebop/characters')
    expect(meta.title).toBe('Cowboy Bebop Characters & Voice Actors - AniDev')
    expect(meta.imageUrl).toBe('/og/anime/1/characters.png')
  })

  it('movies use video.movie', () => {
    expect(
      buildAnimePageMeta({ anime, tab: 'overview', format: 'Movie' }).ogType
    ).toBe('video.movie')
  })
})
