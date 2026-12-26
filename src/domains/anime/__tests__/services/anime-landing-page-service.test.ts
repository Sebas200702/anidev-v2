import { loadAnimeLanding } from '@anime/services/anime-landing-page'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@anime/services/anime', () => ({ animeService: {} }))
vi.mock('@anime/services/anime-landing', () => ({
  animeLandingService: {
    getSeasonFeature: async () => null,
    getLanding: async () => ({
      airing: [],
      genres: [],
      formats: [],
      studios: [],
    }),
  },
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: {
    getAnimeList: async () => ({ value: { list: [], total: 0 } }),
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
