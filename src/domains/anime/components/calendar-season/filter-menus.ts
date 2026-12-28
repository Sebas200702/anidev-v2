/**
 * The four menus of the season list.
 *
 * @module domains/anime/components/calendar-season/filter-menus
 */
import type { Locale } from '@shared/i18n/locales'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { translator } from '@shared/i18n/translate'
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
  items: readonly CalendarSeasonAnime[],
  locale?: Locale
) => {
  const t = translator(locale)
  const catalog = catalogDictionary(locale)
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
      label: t('Format'),
      items: [
        item(t('All'), { format: null }, format === null),
        ...SEASON_FORMATS.map((value) =>
          item(
            catalogLabel(catalog, value),
            { format: value },
            format === value
          )
        ),
      ],
    },
    {
      label: t('Genre'),
      items: [
        item(t('All'), { genre: null }, genre === null),
        ...genres.map((value) =>
          item(catalogLabel(catalog, value), { genre: value }, genre === value)
        ),
      ],
    },
    {
      label: t('Weekday'),
      items: [
        item(t('Any day'), { weekday: null }, weekday === null),
        ...WEEKDAY_ORDER.map((day) =>
          item(t(WEEKDAY_NAMES[day]), { weekday: day }, weekday === day, {
            'data-weekday-link': '',
          })
        ),
      ],
    },
    {
      label: t('Sort'),
      items: SEASON_SORTS.map(({ key, label }) =>
        item(t(label), { sort: key }, sort === key)
      ),
    },
  ]
}
