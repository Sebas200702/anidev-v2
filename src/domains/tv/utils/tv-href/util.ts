/**
 * Routes of the TV pages.
 *
 * @module domains/tv/utils/tv-href/util
 */

export const TV_HOME = '/tv'
export const TV_SEARCH = '/tv/search'
export const TV_LOGIN = '/tv/login'

/** The TV page of an anime. */
export const tvAnimeHref = (malId: number): string => `/tv/anime/${malId}`

/** The TV player of an episode. */
export const tvEpisodeHref = (malId: number, number: number): string =>
  `/tv/anime/${malId}/episode/${number}`

/**
 * The TV page that stands for a page of the site, for links other parts of
 * the app build (continue watching, the player).
 *
 * @returns `undefined` when TV mode has no such page
 */
export const toTvHref = (href: string): string | undefined => {
  const match = /^\/anime\/(\d+)(?:\/episode\/(\d+))?(?:[/?#]|$)/.exec(href)
  if (!match) return undefined
  const [, malId, number] = match
  return number
    ? tvEpisodeHref(Number(malId), Number(number))
    : tvAnimeHref(Number(malId))
}
