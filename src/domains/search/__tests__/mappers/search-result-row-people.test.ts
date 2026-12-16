/**
 * Unit tests for the search page result rows of people and companies.
 *
 * @module domains/search/__tests__/mappers/search-result-row-people
 */
import { describe, expect, it } from 'vitest'
import { mapSearchResultRows } from '@search/mappers/search-result-row'
import type { CatalogSearchResult } from '@search/services/catalog-search'

const rows = (result: unknown) =>
  mapSearchResultRows(result as CatalogSearchResult)

describe('mapSearchResultRows', () => {
  it('links studios and magazines to their own pages', () => {
    const [studio] = rows({
      type: 'studios',
      total: 1,
      list: [
        {
          malId: 11,
          name: 'Madhouse',
          works: 400,
          established: null,
          role: 'studio',
        },
      ],
    })
    expect(studio.href).toBe('/studio/11/madhouse')
    const [magazine] = rows({
      type: 'magazines',
      total: 1,
      list: [
        {
          malId: 83,
          name: 'Shounen Jump (Weekly)',
          works: 900,
          publisher: null,
          topManga: null,
        },
      ],
    })
    expect(magazine.href).toBe('/magazine/83/shounen-jump-weekly')
  })

  it('links staff to their page and marks people round', () => {
    const [staff] = rows({
      type: 'staff',
      total: 1,
      list: [
        {
          malId: 5,
          name: 'Tanezaki, Atsumi',
          imageUrl: '/p.jpg',
          favorites: 10,
          voiceRoles: 185,
          credits: 3,
          birthday: null,
          kind: 'voice-actor',
        },
      ],
    })
    expect(staff).toMatchObject({ tag: 'VOICE ACTOR', isRound: true })
    expect(staff.href).toBe('/staff/5/atsumi-tanezaki')
  })
})
