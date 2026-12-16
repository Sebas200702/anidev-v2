/**
 * Helpers of the home category shelves.
 *
 * @module shared/utils/home-shelf/util
 */
import type { RandomDraw } from '@utils/random-query'
import {
  HOME_SHELF_ERA_CHANCE,
  HOME_SHELF_ERAS,
  HOME_SHELF_FALLBACK_KANJI,
  HOME_SHELF_FORMAT_NOUN,
  HOME_SHELF_GENRES,
  HOME_SHELF_KANJI,
  HOME_SHELF_NOUN,
} from './constants'
import type { HomeShelfHeading, HomeShelfKind, HomeShelfTheme } from './types'

/** Era label: `2013–2019`, `2020–Now`, or `undefined` without an era. */
const formatEra = ({ yearFrom, yearTo }: HomeShelfTheme) => {
  if (!yearFrom && !yearTo) return undefined
  return `${yearFrom ?? '…'}–${yearTo ?? 'Now'}`
}

/**
 * Heading copy of a shelf from the theme it ended up with.
 *
 * @param kind - Catalog of the shelf
 * @param theme - Theme kept after relaxation
 *
 * @example
 * ```typescript
 * describeShelfTheme('anime', { genre: 'Romance', yearFrom: 2020 })
 * // { title: 'Popular Romance anime', detail: '2020–Now', kanji: '恋愛' }
 * ```
 */
export const describeShelfTheme = (
  kind: HomeShelfKind,
  theme: HomeShelfTheme
): HomeShelfHeading => {
  const { genre, format } = theme
  const noun = format ? HOME_SHELF_FORMAT_NOUN[format] : HOME_SHELF_NOUN[kind]
  const key = genre ?? format
  const genrePrefix = genre ? `${genre} ` : ''
  return {
    title: `Popular ${genrePrefix}${noun}`,
    detail: formatEra(theme),
    kanji: (key && HOME_SHELF_KANJI[key]) || HOME_SHELF_FALLBACK_KANJI,
  }
}

/**
 * The optional era draw every shelf adds after its genre or format draw.
 *
 * @remarks Typed on the theme, so it fits any list params with
 * `yearFrom`/`yearTo`.
 */
export const shelfEraDraw = (): RandomDraw<HomeShelfTheme> => ({
  options: HOME_SHELF_ERAS,
  chance: HOME_SHELF_ERA_CHANCE,
})

/** The genre draw of anime and manga shelves (one well-stocked genre). */
export const shelfGenreDraw = (): RandomDraw<HomeShelfTheme> => ({
  options: HOME_SHELF_GENRES.map((genre) => ({ genre })),
})
