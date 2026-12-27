/**
 * One link per destination, for the links section of an entity page.
 *
 * @module domains/people/utils/link-list/util
 */
import type { EntityLink } from '@people/utils/external-links'

/** A link that may name the account it points to (`@NM_NANAPARTY`). */
export type AccountLink = EntityLink & { handle?: string }

/** Networks whose account names ignore case. */
const NETWORK_HOSTS = new Set([
  'x.com',
  'instagram.com',
  'youtube.com',
  'tiktok.com',
])

const WEBSITE = 'Official website'

const hostOf = (href: string) => new URL(href).hostname.replace(/^www\./, '')

const hasCapitals = (text: string) => text !== text.toLowerCase()

const parse = (href: string) => {
  if (!URL.canParse(href)) return { key: href, account: undefined }
  const { hostname, pathname, search, hash } = new URL(href)
  const bare = hostname.replace(/^www\./, '')
  const host = bare === 'twitter.com' ? 'x.com' : bare
  const isNetwork = NETWORK_HOSTS.has(host)
  const path = pathname.replace(/\/+$/, '')
  const name = /^\/@?([\w.]+)$/.exec(path)?.[1]
  return {
    key: `${host}${isNetwork ? path.toLowerCase() : path}${search}${hash}`,
    account: isNetwork ? name : undefined,
  }
}

/** Names the host, and the path if hosts match, of repeated websites. */
const tellApart = (links: EntityLink[]): EntityLink[] => {
  const sites = links.filter(
    ({ label, href }) => label === WEBSITE && URL.canParse(href)
  )
  if (sites.length < 2) return links
  const hosts = sites.map(({ href }) => hostOf(href))
  return links.map((link) => {
    if (!sites.includes(link)) return link
    const host = hostOf(link.href)
    const isShared = hosts.indexOf(host) !== hosts.lastIndexOf(host)
    const path = new URL(link.href).pathname.replace(/\/+$/, '')
    return { ...link, label: `${WEBSITE} · ${host}${isShared ? path : ''}` }
  })
}

/**
 * Drops repeated destinations, keeping the link that has the handle, and
 * labels every account link `Network · @handle`.
 */
export const dedupeLinks = (links: AccountLink[]): EntityLink[] => {
  const kept = new Map<string, AccountLink>()
  for (const link of links) {
    const { key } = parse(link.href)
    const previous = kept.get(key)
    const isNamed = link.handle && !previous?.handle
    const isCapitalised =
      !previous?.handle &&
      hasCapitals(link.href) &&
      !hasCapitals(previous?.href ?? '')
    if (!previous || isNamed || isCapitalised) kept.set(key, link)
  }
  return tellApart(
    [...kept.values()].map(({ label, href, handle }) => {
      const { account } = parse(href)
      const shown = handle ?? (account ? `@${account}` : undefined)
      return { label: shown ? `${label} · ${shown}` : label, href }
    })
  )
}
