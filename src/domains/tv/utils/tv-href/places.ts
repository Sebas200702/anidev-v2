/**
 * Routes of the TV pages that hang from the catalog, and of its sections.
 *
 * @module domains/tv/utils/tv-href/places
 */
import { tvAnimeHref } from './util'

export const TV_LIST = '/tv/list'
export const TV_CALENDAR = '/tv/calendar'
export const TV_EXPLORE = '/tv/explore'
export const TV_NEWS = '/tv/news'
export const TV_SETTINGS = '/tv/settings'

/** Who made or plays in a work: each has one TV page. */
export const TV_ENTITIES = ['character', 'staff', 'studio', 'artist'] as const
export type TvEntityKind = (typeof TV_ENTITIES)[number]

export const isTvEntityKind = (value: unknown): value is TvEntityKind =>
  (TV_ENTITIES as readonly unknown[]).includes(value)

/** The TV page of a character, a person, a studio or an artist. */
export const tvEntityHref = (kind: TvEntityKind, id: number): string =>
  `/tv/${kind}/${id}`

/** The TV player of the trailer of an anime. */
export const tvTrailerHref = (malId: number): string =>
  `${tvAnimeHref(malId)}/trailer`

/** The TV page of an article. */
export const tvNewsHref = (id: number): string => `${TV_NEWS}/${id}`
