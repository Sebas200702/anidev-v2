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
