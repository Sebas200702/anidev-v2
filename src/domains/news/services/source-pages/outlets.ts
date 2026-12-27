/**
 * The only hosts whose articles are read. Their robots.txt and terms allow it;
 * MyAnimeList's do not.
 *
 * @module domains/news/services/source-pages/outlets
 */
export interface Outlet {
  host: string
  /** Class of the element that holds the article's own text. */
  body: string
}

const OUTLETS: Outlet[] = [
  { host: 'animenewsnetwork.com', body: 'meat' },
  { host: 'animecorner.me', body: 'entry-content' },
  { host: 'anmosugoi.com', body: 'entry-content' },
]

export const OUTLET_HOSTS = OUTLETS.map(({ host }) => host)

/** @returns The outlet of an HTTPS URL without credentials or port */
export const outletOf = (raw: string): Outlet | null => {
  if (!URL.canParse(raw)) return null
  const { protocol, username, password, port, hostname } = new URL(raw)
  if (protocol !== 'https:' || username || password || port) return null
  const host = hostname.toLowerCase().replace(/^www\./, '')
  return OUTLETS.find((outlet) => outlet.host === host) ?? null
}

/** Whether some signal has a full article we may read. */
export const hasArticlePage = (signals: { url?: string }[]): boolean =>
  signals.some(({ url }) => !!url && outletOf(url) !== null)
