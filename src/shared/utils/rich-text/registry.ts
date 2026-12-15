/**
 * Registry of the external catalog sites whose links resolve to AniDev pages.
 *
 * @module shared/utils/rich-text/registry
 * @remarks
 * Table-driven: supporting a site is one {@link LINK_SITES} entry (hosts plus
 * one rule per entity kind). Each rule's `pattern` runs against
 * `pathname + search` and captures the id in group 1. The repository maps
 * `(kind, provider)` to the column that stores that id; a rule without a
 * column there is simply never resolved. Links that match no rule (Wikipedia,
 * YouTube, social media, Kitsu slugs...) stay external.
 */
import type { LinkKind, LinkProvider } from './types'

/** One URL shape of a site. */
export interface LinkRule {
  kind: LinkKind
  /** Tested on `pathname + search`; group 1 is the id. */
  pattern: RegExp
  /** The id is a lowercase slug, not a number. */
  slug?: true
}

/** A catalog site. */
export interface LinkSite {
  provider: LinkProvider
  hosts: readonly string[]
  rules: readonly LinkRule[]
}

const numeric = (kind: LinkKind, path: string): LinkRule => ({
  kind,
  pattern: new RegExp(`^/${path}/(\\d{1,10})(?:[/?-]|$)`),
})

const withWww = (host: string): string[] => [host, `www.${host}`]

/** Every supported site. */
export const LINK_SITES: readonly LinkSite[] = [
  {
    provider: 'anilist',
    hosts: withWww('anilist.co'),
    rules: [
      numeric('anime', 'anime'),
      numeric('manga', 'manga'),
      numeric('character', 'character'),
      numeric('staff', 'staff'),
    ],
  },
  {
    provider: 'mal',
    hosts: withWww('myanimelist.net'),
    rules: [
      numeric('anime', 'anime'),
      numeric('manga', 'manga'),
      numeric('character', 'character'),
      numeric('staff', 'people'),
    ],
  },
  {
    provider: 'kitsu',
    hosts: [...withWww('kitsu.app'), ...withWww('kitsu.io')],
    rules: [numeric('anime', 'anime'), numeric('manga', 'manga')],
  },
  {
    provider: 'ann',
    hosts: withWww('animenewsnetwork.com'),
    rules: [
      {
        kind: 'anime',
        pattern: /^\/encyclopedia\/anime\.php\?(?:[^#]*&)?id=(\d{1,10})(?:&|$)/,
      },
    ],
  },
  {
    // Only `/tv/`: `tmdb_id` stores series ids, and movie ids are a different
    // id space that would link the wrong anime.
    provider: 'tmdb',
    hosts: withWww('themoviedb.org'),
    rules: [numeric('anime', 'tv')],
  },
  {
    provider: 'tvdb',
    hosts: withWww('thetvdb.com'),
    rules: [
      numeric('anime', 'dereferrer/series'),
      {
        kind: 'anime',
        pattern: /^\/\?(?:[^#]*&)?tab=series&id=(\d{1,10})(?:&|$)/,
      },
    ],
  },
  {
    provider: 'animethemes',
    hosts: withWww('animethemes.moe'),
    rules: [
      {
        kind: 'anime',
        pattern: /^\/anime\/([A-Za-z0-9_]{1,100})(?:[/?]|$)/,
        slug: true,
      },
    ],
  },
  {
    provider: 'anidb',
    hosts: withWww('anidb.net'),
    rules: [
      numeric('character', 'character'),
      { kind: 'character', pattern: /^\/ch(\d{1,10})(?:[/?]|$)/ },
      {
        kind: 'character',
        pattern:
          /^\/perl-bin\/animedb\.pl\?(?:[^#]*&)?show=character&charid=(\d{1,10})(?:&|$)/,
      },
    ],
  },
]

/** Site by lowercase hostname. */
export const SITE_BY_HOST: ReadonlyMap<string, LinkSite> = new Map(
  LINK_SITES.flatMap((site) => site.hosts.map((host) => [host, site] as const))
)
