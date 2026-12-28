/**
 * Request headers sent to upstream media hosts.
 *
 * @module domains/media/services/media-fetch/headers
 * @remarks
 * Anime CDNs (MAL, AniList, TVDB…) serve hotlink-friendly browser requests,
 * so the default headers mimic a browser coming from MyAnimeList. Wikimedia
 * (Commons logos stored from Wikidata) does the opposite: its robot policy
 * answers a spoofed browser User-Agent with `429 We suspect this request is
 * automated`, and only serves clients that name themselves and give a contact. MangaDex covers
 * answer a spoofed browser with an HTML page, so they get the honest name too.
 *
 * @see https://w.wiki/4wJS (Wikimedia User-Agent policy)
 */

/** Browser User-Agent for hosts that expect one. */
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

/**
 * Honest client name for hosts that reject spoofed browsers, with the public
 * address Wikimedia's policy asks for as the contact. A literal, so that dev
 * and preview origins are never sent.
 */
export const MEDIA_BOT_USER_AGENT = 'AniDevMediaProxy/1.0 (+https://anidev.app)'

/** Where Commons and Wikidata pictures live. */
const WIKIMEDIA_DOMAINS = ['wikimedia.org', 'wikipedia.org', 'wikidata.org']

/** Domains (and their subdomains) that require {@link MEDIA_BOT_USER_AGENT}. */
const BOT_ONLY_DOMAINS = [...WIKIMEDIA_DOMAINS, 'mangadex.org']

/** Domains (and their subdomains) that should not receive a spoofed MAL Referer. */
const NO_REFERER_DOMAINS = ['animethemes.moe']

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

/** Whether `host` matches any domain (or subdomain) in `domains`. */
const matchesDomain = (host: string, domains: readonly string[]): boolean =>
  domains.some((domain) => host === domain || host.endsWith(`.${domain}`))

/** Whether `url` is on a Wikimedia host, which limits how fast we ask. */
export const isWikimediaUrl = (url: string): boolean =>
  matchesDomain(hostOf(url), WIKIMEDIA_DOMAINS)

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
  const host = hostOf(url)
  if (matchesDomain(host, BOT_ONLY_DOMAINS)) {
    return { ...base, 'User-Agent': MEDIA_BOT_USER_AGENT }
  }
  if (matchesDomain(host, NO_REFERER_DOMAINS)) {
    return { ...base, 'User-Agent': BROWSER_USER_AGENT }
  }
  return {
    ...base,
    'User-Agent': BROWSER_USER_AGENT,
    Referer: 'https://myanimelist.net/',
  }
}
