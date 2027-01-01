/**
 * The filters of the TV catalog, as its address holds them.
 *
 * @module domains/tv/utils/explore-query/util
 */
import { TV_CATALOGS, type TvCatalog } from '@tv/utils/card-data'
import { TV_EXPLORE } from '@tv/utils/tv-href'

export interface ExploreQuery {
  catalog: TvCatalog
  genre?: string
  format?: string
  /** Readers a manga is for; only the manga catalog has it. */
  demo?: string
  /** A year (`2024`) or a decade (`1990s`). */
  year?: string
}

/** Single years offered before the decades take over. */
const YEARS = 8
const FIRST_DECADE = 1980

const isCatalog = (value: string | null): value is TvCatalog =>
  (TV_CATALOGS as readonly string[]).includes(value ?? '')

/** Anything that is not a filter is left out instead of failing. */
export const parseExplore = (params: URLSearchParams): ExploreQuery => {
  const catalog = params.get('catalog')
  const year = params.get('year') ?? ''
  return {
    catalog: isCatalog(catalog) ? catalog : 'anime',
    genre: params.get('genre')?.slice(0, 60) || undefined,
    format: params.get('format')?.slice(0, 60) || undefined,
    demo: params.get('demo')?.slice(0, 60) || undefined,
    year: /^(19|20)\d{2}$|^(19|20)\d0s$/.test(year) ? year : undefined,
  }
}

/** Address of the same filters with `change` on top, from the first page. */
export const exploreHref = (
  query: ExploreQuery,
  change: Partial<ExploreQuery> = {}
): string => {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...query, ...change }))
    if (value) params.set(key, value)
  return `${TV_EXPLORE}?${params}`
}

/** The newest years one by one, then whole decades. */
export const exploreYears = (now: number): string[] => {
  const last = new Date(now).getUTCFullYear()
  const decades: string[] = []
  for (
    let start = Math.floor((last - YEARS) / 10) * 10;
    start >= FIRST_DECADE;
    start -= 10
  )
    decades.push(`${start}s`)
  return [
    ...Array.from({ length: YEARS }, (_, index) => String(last - index)),
    ...decades,
  ]
}

/** The range a year or a decade stands for, as the catalogs take it. */
export const yearRange = (
  year: string | undefined
): { yearFrom?: number; yearTo?: number } => {
  if (!year) return {}
  const from = Number.parseInt(year, 10)
  return { yearFrom: from, yearTo: year.endsWith('s') ? from + 9 : from }
}
