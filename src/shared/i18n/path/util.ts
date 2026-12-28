/**
 * Language prefixes in URLs.
 *
 * @module shared/i18n/path/util
 * @remarks Only pages carry a prefix: endpoints, media and files are shared by
 * every language, so `/es/api/...` is not a route.
 */
import {
  DEFAULT_LOCALE,
  type Locale,
  LOCALES,
  localeInfo,
} from '@shared/i18n/locales'

const SHARED_ROOTS =
  /^\/(api|media|og|_astro|_image|_server-islands|sitemaps|magazines|placeholders)(\/|$)/

const FILE =
  /\/[^/]+\.(png|jpe?g|webp|svg|ico|xml|txt|json|js|css|webmanifest)$/

const isPagePath = (path: string): boolean =>
  !SHARED_ROOTS.test(path) && !FILE.test(path)

const firstSegment = (path: string): string => path.split(/[/?#]/)[1] ?? ''

const prefixed = (path: string) =>
  LOCALES.find(({ prefix }) => prefix && prefix === firstSegment(path))

/**
 * Splits a request path into its language and the path routes know.
 *
 * @param pathname - Request pathname
 * @returns The language and the unprefixed path
 */
export const splitLocalePath = (
  pathname: string
): { locale: Locale; path: string } => {
  const match = prefixed(pathname)
  const path = match ? pathname.slice(match.prefix.length + 1) || '/' : ''
  return match && isPagePath(path)
    ? { locale: match.tag, path }
    : { locale: DEFAULT_LOCALE, path: pathname }
}

/**
 * Adds the language prefix to a root-relative page link.
 *
 * @param href - Link as written for English
 * @param locale - Language of the page showing it
 * @returns The link in that language; anything that is not a page is unchanged
 */
export const localizeHref = (href: string, locale: Locale): string => {
  const { prefix } = localeInfo(locale)
  if (!prefix || !href.startsWith('/') || href.startsWith('//')) return href
  const [path] = href.split(/[?#]/, 1)
  if (!isPagePath(path) || prefixed(href)) return href
  const rest = href.slice(path.length)
  return `/${prefix}${path === '/' ? '' : path}${rest}`
}
