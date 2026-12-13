/**
 * Links from entity chips, names and rows to their filtered catalog view.
 *
 * @module domains/search/utils/entity-href/util
 * @remarks
 * Only anime and manga have their own pages. Every other entity (characters,
 * people, studios, magazines, genres) opens the catalog view that lists it,
 * so a chip or a name never dead-ends. When one of them gets a page, switch
 * the builder here and every surface follows.
 */
import { buildSearchPath } from '../search-url'
import type { SearchUrlState } from '../search-url'

const open = (
  state: Pick<SearchUrlState, 'type'> & Partial<SearchUrlState>
): string =>
  buildSearchPath({
    genre: [],
    status: [],
    format: [],
    page: 1,
    ...state,
  })

/** Characters catalog filtered by a name; `undefined` for a blank name. */
export const buildCharacterHref = (name: string): string | undefined =>
  name.trim() ? open({ type: 'characters', q: name }) : undefined

/** Staff catalog filtered by a name (authors, artists, voice actors). */
export const buildPersonHref = (name: string): string | undefined =>
  name.trim() ? open({ type: 'staff', q: name }) : undefined

/** Genre or theme view of the anime or manga catalog. */
export const buildGenreHref = (type: 'anime' | 'manga', name: string): string =>
  open({ type, genre: [name] })

/**
 * Theme of the anime or manga catalog.
 *
 * @remarks The catalog has no theme filter (the genre facet holds genres
 * only), so a theme opens the search of its name.
 */
export const buildThemeHref = (type: 'anime' | 'manga', name: string): string =>
  open({ type, q: name })

/** Manga catalog filtered by a demographic (`Seinen`, `Shounen`…). */
export const buildDemographicHref = (name: string): string =>
  open({ type: 'manga', demo: [name] })

/** Manga catalog filtered by a serialization magazine. */
export const buildMagazineHref = (magazineId: number): string =>
  open({ type: 'manga', magazine: [magazineId] })

/** Anime catalog filtered by a studio, licensor or producer. */
export const buildStudioHref = (producerId: number): string =>
  open({ type: 'anime', producer: [producerId] })
