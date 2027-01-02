/**
 * Routes of the TV pages that hang from the catalog, and of its sections.
 *
 * @module domains/tv/utils/tv-href/places
 */
import { toTvHref, tvAnimeHref } from './util'

export const TV_ANIME = '/tv/anime'
export const TV_MANGA = '/tv/manga'
export const TV_MUSIC = '/tv/music'
export const TV_LIST = '/tv/list'
export const TV_CALENDAR = '/tv/calendar'
export const TV_EXPLORE = '/tv/explore'
export const TV_NEWS = '/tv/news'
export const TV_SETTINGS = '/tv/settings'

/** Who made or plays in a work: each has one TV page. */
export const TV_ENTITIES = [
  'character',
  'staff',
  'studio',
  'artist',
  'magazine',
] as const
export type TvEntityKind = (typeof TV_ENTITIES)[number]

export const isTvEntityKind = (value: unknown): value is TvEntityKind =>
  (TV_ENTITIES as readonly unknown[]).includes(value)

/** The TV page of somebody or of a company. */
export const tvEntityHref = (kind: TvEntityKind, id: number): string =>
  `/tv/${kind}/${id}`

/** The TV player of the trailer of an anime. */
export const tvTrailerHref = (malId: number): string =>
  `${tvAnimeHref(malId)}/trailer`

/** The TV page of an article. */
export const tvNewsHref = (id: number): string => `${TV_NEWS}/${id}`

const ENTITY = /^\/(character|staff|artist|studio|magazine)\/(\d+)(?:[/?#]|$)/

/**
 * The TV page that stands for a link of the home's trending list. Studios and
 * magazines come there as a search filtered by their id.
 *
 * @returns `undefined` when TV mode has no such page
 */
export const toTvPlace = (href: string): string | undefined => {
  const [, kind, id] = ENTITY.exec(href) ?? []
  if (isTvEntityKind(kind)) return tvEntityHref(kind, Number(id))
  const params = new URL(href, 'http://tv').searchParams
  const studio = Number(params.get('producer'))
  if (studio > 0) return tvEntityHref('studio', studio)
  const magazine = Number(params.get('magazine'))
  return magazine > 0 ? tvEntityHref('magazine', magazine) : toTvHref(href)
}
