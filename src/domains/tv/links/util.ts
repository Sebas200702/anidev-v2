/**
 * The TV page that stands for any page of the site.
 *
 * @module domains/tv/links/util
 */
import { TV_CATALOGS, type TvCatalog } from '@tv/utils/card-data'
import { exploreHref } from '@tv/utils/explore-query'
import { TV_CALENDAR, TV_NEWS, TV_SEARCH, toTvPlace } from '@tv/utils/tv-href'

const SECTIONS: Record<string, string> = {
  '/calendar': TV_CALENDAR,
  '/news': TV_NEWS,
  '/search': TV_SEARCH,
}

/** `slice-of-life` → `Slice Of Life`; the catalog ignores how it is spelled. */
const fromSlug = (slug: string | undefined): string | undefined =>
  slug
    ?.split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

/** A search of the site, with its genre when it has one. */
const toExplore = (path: string): string | undefined => {
  const [, catalog, slug] =
    /^\/search\/(anime|manga|music)(?:\/genre-([a-z0-9-]+))?(?:\/|$)/.exec(
      path
    ) ?? []
  return TV_CATALOGS.some((known) => known === catalog)
    ? exploreHref({ catalog: catalog as TvCatalog, genre: fromSlug(slug) })
    : undefined
}

/**
 * @param href - Path and query of a page of the site, without its language
 * @returns `undefined` when TV mode has no such page, or it is already one
 */
export const toTvPage = (href: string): string | undefined => {
  const { pathname } = new URL(href, 'http://tv')
  return SECTIONS[pathname] ?? toTvPlace(href) ?? toExplore(pathname)
}
