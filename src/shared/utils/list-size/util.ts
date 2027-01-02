/**
 * How the person wants pages drawn: items per list part and title language.
 *
 * @module shared/utils/list-size/util
 * @remarks
 * Both preferences live in the browser. One cookie carries them to the server
 * as `<size>.<language>`, only when they are not the default. At the edge a
 * Cloudflare rule copies that value into `?_view=`, so each variant has its own
 * cache entry (`docs/runbooks/view-variants-cache.md`).
 */
export const LIST_SIZES = [12, 24, 48] as const
export type ListSize = (typeof LIST_SIZES)[number]
export const DEFAULT_LIST_SIZE: ListSize = 24

const TITLE_LANGS = ['romaji', 'en', 'ja'] as const
export type ViewTitleLang = (typeof TITLE_LANGS)[number]

export const VIEW_COOKIE = 'anidev-view'
/** Query parameter the edge rule adds. */
export const VIEW_PARAM = '_view'
/** Header the server entry moves the parameter to, so no page sees it. */
export const VIEW_HEADER = 'x-anidev-view'

export interface ViewPreference {
  size: ListSize
  titles: ViewTitleLang
  /** `null` for the default view. */
  key: string | null
}

const DEFAULT_KEY = `${DEFAULT_LIST_SIZE}.romaji`

/** @returns The view of the cookie; anything unknown reads as the default */
export const readView = (cookieHeader?: string | null): ViewPreference => {
  const value = cookieHeader
    ?.split(';')
    .map((pair) => pair.trim().split('='))
    .find(([name]) => name === VIEW_COOKIE)?.[1]
  const [rawSize, rawTitles] = value?.split('.') ?? []
  const size =
    LIST_SIZES.find((known) => String(known) === rawSize) ?? DEFAULT_LIST_SIZE
  const titles = TITLE_LANGS.find((known) => known === rawTitles) ?? 'romaji'
  const key = `${size}.${titles}`
  return { size, titles, key: key === DEFAULT_KEY ? null : key }
}
