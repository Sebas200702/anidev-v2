/**
 * Every full list on the board `Cards-view-switch` renders both layouts and
 * names the one it starts with.
 *
 * @module shared/__tests__/components/view-switch-lists
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src', path), 'utf8')

const sections = 'domains/'
const BOTH: [string, string[]][] = [
  ['anime cast', ['anime/components/anime-cast/anime-cast.astro']],
  [
    'anime staff',
    [
      'anime/components/anime-staff-list/anime-staff-list.astro',
      'anime/components/anime-staff-list/staff-grid.astro',
    ],
  ],
  ['anime music', ['anime/components/anime-music/anime-music.astro']],
  [
    'anime related',
    [
      'anime/components/anime-related/anime-related.astro',
      'anime/components/anime-related/related-rows.astro',
    ],
  ],
  [
    'manga related',
    [
      'manga/components/manga-related/manga-related.astro',
      'manga/components/manga-related/related-rows.astro',
    ],
  ],
  ['voice actors', ['people/components/voice-actors/voice-actors.astro']],
  [
    'roles',
    [
      'people/components/person-details/panel.astro',
      'people/components/role-card/role-rows.astro',
    ],
  ],
  ['appearances', ['people/components/character-details/panel.astro']],
  ['artist songs', ['music/components/artist-details/artist-songs.astro']],
  [
    'artist voices',
    [
      'music/components/artist-details/artist-voices.astro',
      'people/components/role-card/role-rows.astro',
    ],
  ],
  ['artist anime', ['music/components/artist-details/artist-anime.astro']],
  [
    'artist relatives',
    ['music/components/artist-details/artist-relatives.astro'],
  ],
  ['studio', ['producer/components/studio-page/studio-page.astro']],
  ['magazine', ['producer/components/magazine-page/magazine-page.astro']],
  ['news', ['news/components/news-day/news-day.astro']],
  [
    'search',
    [
      'search/components/search-results/search-results.astro',
      'search/components/search-results/results-list.astro',
    ],
  ],
]

describe('full lists', () => {
  it.each(BOTH)('%s renders both layouts', (_name, files) => {
    const source = files.map((file) => read(sections + file)).join('\n')
    // The search draws one of the two grids only when it has both layouts.
    expect(source).toMatch(/data-view="grid"|hasList \? 'grid'/)
    expect(source).toContain('data-view="list"')
  })

  it('names the default on the section, with or without a switch', () => {
    for (const file of [
      'shared/components/entity-page/entity-section.astro',
      'domains/anime/components/detail-section/detail-section.astro',
    ]) {
      expect(read(file)).toContain('data-view-root={view ?? defaultView}')
    }
  })

  it('offers the switch in the search toolbar on phones and in the news header', () => {
    const toolbar = read(
      'domains/search/components/search-toolbar/search-toolbar.astro'
    )
    expect(toolbar).toContain('<ViewSwitch')
    expect(toolbar).not.toContain('max-md:hidden')
    expect(
      read('domains/news/components/news-header/news-header.astro')
    ).toContain('<ViewSwitch')
  })

  it('opens the news as a grid until a choice', () => {
    const header = read('domains/news/components/news-header/news-header.astro')
    expect(header).not.toContain('checked="list"')
    expect(read('domains/news/components/news-day/news-day.astro')).toContain(
      'data-view-root="grid"'
    )
  })

  it('lets the artist overview of anime follow the preference', () => {
    const anime = read(
      'domains/music/components/artist-details/artist-anime.astro'
    )
    expect(anime).toContain('defaultView="grid"')
    expect(anime).not.toMatch(/!tabHref && \(\s*<ul data-view="list"/)
  })

  it('raises the first covers without loading a hidden layout', () => {
    for (const file of ['search-results', 'results-list']) {
      const source = read(
        `domains/search/components/search-results/${file}.astro`
      )
      expect(source).toContain('getCoverPriority(index')
      expect(source).not.toContain('picturePriority')
    }
  })
})
