/**
 * Request headers sent to upstream media hosts.
 *
 * @module domains/media/services/media-fetch/headers
 * @remarks
 * Anime CDNs (MAL, AniList, TVDB…) serve hotlink-friendly browser requests,
 * so the default headers mimic a browser coming from MyAnimeList. Wikimedia
 * (Commons logos stored from Wikidata) does the opposite: its robot policy
 * answers a spoofed browser User-Agent with `429 We suspect this request is
 * automated`, and only serves clients that name themselves. MangaDex covers
 * answer a spoofed browser with an HTML page, so they get the honest name too.
 *
 * @see https://w.wiki/4wJS (Wikimedia User-Agent policy)
 */

/** Browser User-Agent for hosts that expect one. */
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

/** Honest client name for hosts that reject spoofed browsers. */
export const MEDIA_BOT_USER_AGENT = 'AniDevMediaProxy/1.0 (image optimizer)'

/** Domains (and their subdomains) that require {@link MEDIA_BOT_USER_AGENT}. */
const BOT_ONLY_DOMAINS = [
  'wikimedia.org',
  'wikipedia.org',
  'wikidata.org',
  'mangadex.org',
]

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

/** Whether `url` belongs to a host that rejects browser User-Agents. */
const requiresBotUserAgent = (url: string): boolean => {
  const host = hostOf(url)
  return BOT_ONLY_DOMAINS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  )
}

/**
 * Headers for an upstream media request.
 *
 * @param url - Starting URL (redirect hops reuse its headers; Commons only
 * redirects within Wikimedia)
 * @param accept - `Accept` header value
 * @returns Browser-like headers, or honest bot headers for Wikimedia hosts
 */
export const upstreamHeaders = (
  url: string,
  accept: string
): Record<string, string> => {
  const base = { Accept: accept, 'Accept-Encoding': 'gzip, deflate, br' }
  if (requiresBotUserAgent(url)) {
    return { ...base, 'User-Agent': MEDIA_BOT_USER_AGENT }
  }
  return {
    ...base,
    'User-Agent': BROWSER_USER_AGENT,
    Referer: 'https://myanimelist.net/',
  }
}
