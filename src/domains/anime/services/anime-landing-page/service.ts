/**
 * Everything `/anime` shows, loaded together.
 *
 * @module domains/anime/services/anime-landing-page/service
 */
import { animeService } from '@anime/services/anime'
import { animeLandingService } from '@anime/services/anime-landing'
import { animeListService } from '@anime/services/anime-list'
import type { AnimeFiltersParams } from '@anime/types'
import { AIRING_WINDOW_MS, upcomingSlots } from '@anime/utils/airing-next'
import { calendarHref } from '@anime/utils/calendar-url'
import { getSeasonTabs } from '@anime/utils/season-tabs'
import { buildSearchPath } from '@search/utils/search-url'
import { LANDING_DECADES, searchState } from './helpers'
import type { AnimeLandingRequest } from './types'

const list = (params: Partial<AnimeFiltersParams>) =>
  animeListService.getAnimeList({ page: 1, limit: 12, ...params })

/**
 * @param request - The moment, the season on air and the `?season=` value
 * @returns The props of every section of the landing
 * @throws {InfraError} On repository or cache failures
 */
export const loadAnimeLanding = async ({
  now,
  season,
  seasonParam,
}: AnimeLandingRequest) => {
  const { tabs, selected } = getSeasonTabs(season, seasonParam)
  const current = {
    season: season.name.toLowerCase(),
    year: season.year,
    sort: 'popularity' as const,
  }
  const [onAir, shelf, feature, landing, top, all, ...eras] = await Promise.all(
    [
      list(current),
      list({ ...selected, sort: 'popularity' }),
      animeLandingService.getSeasonFeature(season.name, season.year),
      animeLandingService.getLanding(),
      list({ limit: 5, sort: 'score' }),
      list({ limit: 1 }),
      ...LANDING_DECADES.map(({ yearFrom, yearTo }) =>
        list({ limit: 1, sort: 'popularity', yearFrom, yearTo })
      ),
    ]
  )
  const first = top.value.list[0]
  const [details, studio] = first
    ? await Promise.all([
        animeService.getAnimeDetails(first.malId),
        animeLandingService.getStudioName(first.malId),
      ])
    : [null, null]

  return {
    hero: {
      season: season.name,
      year: season.year,
      week: season.week,
      totalWeeks: season.totalWeeks,
      seasonCount: onAir.value.total,
      totalCount: all.value.total,
      feature,
      leaders: onAir.value.list.slice(0, 5),
      searchHref: buildSearchPath(searchState({})),
    },
    airing: {
      slots: upcomingSlots(landing.airing, now.getTime(), AIRING_WINDOW_MS),
      now: now.getTime(),
    },
    shelf: {
      tabs,
      items: shelf.value.list,
      viewAllHref: calendarHref({
        view: 'season',
        year: selected.year,
        season: selected.season,
      }),
    },
    top: {
      items: top.value.list,
      lead: details
        ? {
            synopsis: details.value.synopsis,
            genres: details.value.genres,
            studio,
          }
        : null,
      viewAllHref: buildSearchPath(searchState({ sort: 'score' })),
    },
    browse: {
      genres: landing.genres.map((genre) => ({
        ...genre,
        href: buildSearchPath(searchState({ genre: [genre.name] })),
      })),
      formats: landing.formats.map((format) => ({
        ...format,
        href: buildSearchPath(searchState({ format: [format.name] })),
      })),
      allHref: '/search',
    },
    studios: { studios: landing.studios, allHref: '/search/studios' },
    decades: LANDING_DECADES.flatMap(({ label, yearFrom, yearTo }, index) => {
      const anime = eras[index].value.list[0]
      if (!anime) return []
      const href = buildSearchPath(searchState({ yearFrom, yearTo }))
      return [{ label, href, anime }]
    }),
  }
}
