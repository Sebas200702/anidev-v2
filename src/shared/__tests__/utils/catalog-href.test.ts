import { describe, expect, it } from 'vitest'
import {
  buildCatalogHref,
  buildCatalogSlug,
  buildNamedEntityHref,
} from '@utils/entity-route'

describe('buildCatalogSlug', () => {
  it('matches the slug the anime and manga pages redirect to', () => {
    expect(buildCatalogSlug('Fullmetal Alchemist: Brotherhood')).toBe(
      'fullmetal-alchemist-brotherhood'
    )
    expect(buildCatalogSlug('Berserk')).toBe('berserk')
  })
})

describe('buildCatalogHref', () => {
  it('builds the canonical slug URL', () => {
    expect(buildCatalogHref('manga', 2, 'Berserk')).toBe('/manga/2/berserk')
    expect(
      buildCatalogHref('anime', 5114, 'Fullmetal Alchemist: Brotherhood')
    ).toBe('/anime/5114/fullmetal-alchemist-brotherhood')
  })

  it('percent-encodes symbols like the page redirect does', () => {
    expect(buildCatalogHref('anime', 1, 'Gintama°')).toBe(
      `/anime/1/${encodeURIComponent('gintama°')}`
    )
  })

  it('falls back to the id URL when the title gives no slug', () => {
    expect(buildCatalogHref('manga', 2, '')).toBe('/manga/2')
    expect(buildCatalogHref('manga', 2, '   ')).toBe('/manga/2')
  })
})

describe('buildNamedEntityHref', () => {
  it('uses the entity-page slug rule', () => {
    expect(buildNamedEntityHref('studio', 1, 'Studio Pierrot')).toBe(
      '/studio/1/studio-pierrot'
    )
    expect(buildNamedEntityHref('magazine', 1, 'Big Comic Original')).toBe(
      '/magazine/1/big-comic-original'
    )
  })
})

describe('buildCatalogHref for music', () => {
  it('builds the canonical song URL from the title', () => {
    expect(buildCatalogHref('music', 5002, 'Gurenge')).toBe(
      '/music/5002/gurenge'
    )
    expect(buildCatalogHref('music', 7, "Don't Say Lazy")).toBe(
      '/music/7/dont-say-lazy'
    )
  })

  it('falls back to the bare id URL when the title gives no slug', () => {
    expect(buildCatalogHref('music', 5002, '')).toBe('/music/5002')
    expect(buildCatalogHref('music', 5002, null)).toBe('/music/5002')
  })

  it('leaves anime and manga output unchanged', () => {
    expect(buildCatalogHref('anime', 1, 'Cowboy Bebop')).toBe(
      '/anime/1/cowboy-bebop'
    )
    expect(buildCatalogHref('manga', 2, 'Berserk')).toBe('/manga/2/berserk')
  })
})
