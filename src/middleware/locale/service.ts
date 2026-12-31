/**
 * Puts a rendered response into the language of its URL.
 *
 * @module middleware/locale/service
 * @remarks Pages write English paths; the links, the canonical URL and
 * redirects get the language prefix here, so no component has to. The rewriter
 * is Bun's streaming `HTMLRewriter`, so under `astro dev` on Node links stay
 * unprefixed (`bun --bun astro dev` covers it).
 */
import { type Locale, localeInfo } from '@shared/i18n/locales'
import { localizeHref, splitLocalePath } from '@shared/i18n/path'
import type { APIContext, MiddlewareNext } from 'astro'
import { runWithUiTexts } from './ui-texts'

interface Element {
  getAttribute: (name: string) => string | null
  setAttribute: (name: string, value: string) => void
}

interface Rewriter {
  on: (selector: string, handlers: { element: (el: Element) => void }) => this
  transform: (response: Response) => Response
}

const TARGETS = [
  ['a[href]:not([hreflang])', 'href'],
  ['form[action]', 'action'],
  ['link[rel="canonical"]', 'href'],
  ['meta[property="og:url"]', 'content'],
] as const

const localizeTarget = (
  value: string,
  locale: Locale,
  origin: string
): string =>
  value.startsWith(`${origin}/`)
    ? `${origin}${localizeHref(value.slice(origin.length), locale)}`
    : localizeHref(value, locale)

const rewriteLinks = (
  response: Response,
  locale: Locale,
  origin: string
): Response => {
  const Constructor = (globalThis as { HTMLRewriter?: new () => Rewriter })
    .HTMLRewriter
  if (!Constructor) return response
  const rewriter = new Constructor()
  for (const [selector, attribute] of TARGETS) {
    rewriter.on(selector, {
      element: (el) => {
        const value = el.getAttribute(attribute)
        if (value === null) return
        el.setAttribute(attribute, localizeTarget(value, locale, origin))
      },
    })
  }
  return rewriter.transform(response)
}

/**
 * Localizes redirects and HTML links, and keeps unreviewed languages out of
 * search engines.
 *
 * @param response - Downstream response (any type is passed through)
 * @param locale - Language of the request URL
 * @param origin - Public origin, for the absolute canonical URLs
 * @returns The response in that language
 */
export const localizeResponse = <T>(
  response: T,
  locale: Locale,
  origin: string
): T => {
  const info = localeInfo(locale)
  if (!info.prefix || !(response instanceof Response)) return response
  const headers = new Headers(response.headers)
  const location = headers.get('Location')
  if (location) {
    headers.set('Location', localizeTarget(location, locale, origin))
  }
  if (info.status === 'beta') headers.set('X-Robots-Tag', 'noindex, follow')
  const localized = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
  const isHtml = headers.get('content-type')?.includes('text/html')
  return (isHtml ? rewriteLinks(localized, locale, origin) : localized) as T
}

/**
 * Reads the language of a request. A prefix only picks the text: every rule of
 * the middleware, and the router, work on the unprefixed path.
 *
 * @param context - Request context; receives `locals.locale`
 * @param next - Continues the chain, rewritten to the unprefixed route
 * @returns The language, that path and the continuation
 */
export const readLocale = (
  context: Pick<APIContext, 'url' | 'locals'>,
  next: MiddlewareNext
) => {
  const found = splitLocalePath(context.url.pathname)
  const { path } = found
  // `Astro.rewrite` runs the middleware again on the unprefixed path (404).
  const isRewrite = path === context.url.pathname
  const locale = (isRewrite && context.locals.locale) || found.locale
  context.locals.locale = locale
  const proceed = () =>
    runWithUiTexts(locale, () =>
      path === context.url.pathname
        ? next()
        : next(`${path}${context.url.search}`)
    )
  return { locale, pathname: path, proceed }
}
