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

/** The TV page of a manga. */
export const tvMangaHref = (malId: number): string => `/tv/manga/${malId}`

/** The TV reader of a chapter (`12`, or `n12` for one with no source yet). */
export const tvChapterHref = (
  malId: number,
  chapterId: string | number
): string => `/tv/manga/${malId}/chapter/${chapterId}`

/** The TV player of a song. */
export const tvMusicHref = (id: number): string => `/tv/music/${id}`

const ANIME = /^\/anime\/(\d+)(?:\/episode\/(\d+))?(?:[/?#]|$)/
const MANGA = /^\/manga\/(\d+)(?:\/chapter\/(n?[\d.]+))?(?:[/?#]|$)/
const MUSIC = /^\/music\/(\d+)(?:[/?#]|$)/

/**
 * The TV page that stands for a page of the site, for links other parts of
 * the app build (continue watching, the player).
 *
 * @returns `undefined` when TV mode has no such page
 */
export const toTvHref = (href: string): string | undefined => {
  const [, animeId, number] = ANIME.exec(href) ?? []
  if (animeId)
    return number
      ? tvEpisodeHref(Number(animeId), Number(number))
      : tvAnimeHref(Number(animeId))
  const [, mangaId, chapterId] = MANGA.exec(href) ?? []
  if (mangaId)
    return chapterId
      ? tvChapterHref(Number(mangaId), chapterId)
      : tvMangaHref(Number(mangaId))
  const [, musicId] = MUSIC.exec(href) ?? []
  return musicId ? tvMusicHref(Number(musicId)) : undefined
}
