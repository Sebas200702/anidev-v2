import { loadAnimeLanding } from '@anime/services/anime-landing-page'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@anime/services/anime', () => ({
  animeService: {
    getAnimeDetails: async () => ({ value: { synopsis: '', genres: [] } }),
  },
}))
vi.mock('@anime/services/anime-landing', () => ({
  animeLandingService: {
    getSeasonFeature: async () => null,
    getLanding: async () => ({
      airing: [],
      genres: [],
      formats: [],
      studios: [],
    }),
    getStudioName: async () => null,
  },
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: {
    getAnimeList: async () => ({ value: { list: [{ malId: 1 }], total: 1 } }),
  },
}))

const viewAllHref = async (seasonParam: string | null) => {
  const { shelf } = await loadAnimeLanding({
    now: new Date('2026-12-26T00:00:00Z'),
    season: { name: 'Fall', year: 2026, week: 12, totalWeeks: 13 },
    seasonParam,
  })
  return shelf.viewAllHref
}

describe('loadAnimeLanding shelf.viewAllHref', () => {
  it('opens the calendar on the season on air', async () => {
    expect(await viewAllHref(null)).toBe(
      '/calendar?view=season&year=2026&season=fall'
    )
  })

  it('opens the calendar on the selected tab, in the next year', async () => {
    expect(await viewAllHref('winter-2027')).toBe(
      '/calendar?view=season&year=2027&season=winter'
    )
  })
})

describe('loadAnimeLanding decades', () => {
  it('starts with the 80s, linking to its year range', async () => {
    const { decades } = await loadAnimeLanding({
      now: new Date('2026-12-26T00:00:00Z'),
      season: { name: 'Fall', year: 2026, week: 12, totalWeeks: 13 },
      seasonParam: null,
    })
    expect(decades[0]?.label).toBe('80s')
    expect(decades[0]?.href).toContain('1980')
    expect(decades[0]?.href).toContain('1989')
  })
})
