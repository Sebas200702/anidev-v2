/**
 * @module domains/music/utils/music-href/util
 * @remarks The one place that builds the URL of a song page. Every song link
 * in the app (search cards, quick search, anime themes, queue) goes through
 * {@link buildMusicHref}, so the route can change in one edit.
 */
import { slugify } from '@shared/utils/string/slugify-util'

/** Slug used when the title has no letters or digits. */
const FALLBACK_SLUG = 'song'

/** Fields of a song needed to link to its page. */
export interface MusicHrefTarget {
  id: number
  title?: string | null
}

/**
 * Turns a song title into the readable part of its URL.
 *
 * @example
 * ```typescript
 * slugifyMusicTitle('Anytime Anywhere') // 'anytime-anywhere'
 * ```
 */
export const slugifyMusicTitle = (title: string | null | undefined): string =>
  slugify(title ?? '') || FALLBACK_SLUG

/**
 * Canonical URL of a song page: `/music/:id/:slug`.
 *
 * @remarks The slug is percent-encoded so non-latin titles stay valid in a
 * `Location` header. Only the id decides which song opens; a stale slug is
 * redirected by the page.
 * @example
 * ```typescript
 * buildMusicHref({ id: 12476, title: 'Anytime Anywhere' })
 * // '/music/12476/anytime-anywhere'
 * ```
 */
export const buildMusicHref = ({ id, title }: MusicHrefTarget): string =>
  `/music/${id}/${encodeURIComponent(slugifyMusicTitle(title))}`
