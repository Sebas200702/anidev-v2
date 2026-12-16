/**
 * Unit tests for the entity link builders.
 *
 * @module domains/search/__tests__/utils/entity-href
 */
import { describe, expect, it } from 'vitest'
import {
  buildCharacterHref,
  buildDemographicHref,
  buildGenreHref,
  buildMagazineHref,
  buildPersonHref,
  buildStudioHref,
  buildThemeHref,
} from '@search/utils/entity-href'

describe('entity-href', () => {
  it('links a character to the characters catalog filtered by name', () => {
    expect(buildCharacterHref('Guts')).toBe('/search/characters/q-guts')
  })

  it('links a person to the staff catalog filtered by name', () => {
    expect(buildPersonHref('Miura, Kentarou')).toBe(
      '/search/staff/q-miura-kentarou'
    )
  })

  it('links a genre to the catalog of its own kind', () => {
    expect(buildGenreHref('manga', 'Slice of Life')).toBe(
      '/search/manga/genre-slice-of-life'
    )
    expect(buildGenreHref('anime', 'Action')).toBe('/search/anime/genre-action')
  })

  it('links a theme to the name search of its catalog', () => {
    expect(buildThemeHref('manga', 'Gore')).toBe('/search/manga/q-gore')
  })

  it('links a demographic to the manga catalog', () => {
    expect(buildDemographicHref('Seinen')).toBe('/search/manga/demo-seinen')
  })

  it('links magazines and studios by id', () => {
    expect(buildMagazineHref(83)).toBe('/search/manga/magazine-83')
    expect(buildStudioHref(21)).toBe('/search/anime/producer-21')
  })

  it('returns nothing for a blank name', () => {
    expect(buildCharacterHref('  ')).toBeUndefined()
    expect(buildPersonHref('')).toBeUndefined()
  })
})
