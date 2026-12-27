import { describe, expect, it } from 'vitest'
import { ABOUT_SOURCES } from '@components/about/constants'
import { FOOTER_DATA_SOURCES } from '@components/footer/constants'

describe('data source credits', () => {
  it('credits TMDB with the notice its terms require', () => {
    expect(ABOUT_SOURCES.find(({ name }) => name === 'TMDB')).toMatchObject({
      href: 'https://www.themoviedb.org',
      notice:
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    })
  })

  it('names TMDB, AnimeThemes and Wikimedia Commons on both the About page and the footer', () => {
    for (const name of ['TMDB', 'AnimeThemes', 'Wikimedia Commons']) {
      expect(
        ABOUT_SOURCES.filter((source) => source.name === name)
      ).toHaveLength(1)
      expect(FOOTER_DATA_SOURCES).toContain(name)
    }
  })
})
