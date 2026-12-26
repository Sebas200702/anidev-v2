/**
 * The four menus of the season list.
 *
 * @module domains/anime/components/calendar-season/filter-menus
 */
import type { CalendarSeasonAnime } from '@anime/types'
import { SEASON_FORMATS, SEASON_SORTS } from '@anime/utils/calendar-season'
import { WEEKDAY_NAMES } from '@anime/utils/calendar-time'
import {
  seasonHref,
  type SeasonChange,
  type SeasonPageState,
} from '@anime/utils/calendar-url'

/** Monday first, as the week view orders them. */
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

export const buildFilterMenus = (
  state: SeasonPageState,
  items: readonly CalendarSeasonAnime[]
) => {
  const { format, genre, weekday, sort } = state.filters
  const item = (
    label: string,
    change: SeasonChange,
    isCurrent: boolean,
    data?: Record<string, string>
  ) => ({ label, href: seasonHref(state, change), isCurrent, data })
  const genres = [...new Set(items.flatMap((anime) => anime.genres))].sort(
    (a, b) => a.localeCompare(b)
  )
  return [
    {
      label: 'Format',
      items: [
        item('All', { format: null }, format === null),
        ...SEASON_FORMATS.map((value) =>
          item(value, { format: value }, format === value)
        ),
      ],
    },
    {
      label: 'Genre',
      items: [
        item('All', { genre: null }, genre === null),
        ...genres.map((value) =>
          item(value, { genre: value }, genre === value)
        ),
      ],
    },
    {
      label: 'Weekday',
      items: [
        item('Any day', { weekday: null }, weekday === null),
        ...WEEKDAY_ORDER.map((day) =>
          item(WEEKDAY_NAMES[day], { weekday: day }, weekday === day, {
            'data-weekday-link': '',
          })
        ),
      ],
    },
    {
      label: 'Sort',
      items: SEASON_SORTS.map(({ key, label }) =>
        item(label, { sort: key }, sort === key)
      ),
    },
  ]
}
