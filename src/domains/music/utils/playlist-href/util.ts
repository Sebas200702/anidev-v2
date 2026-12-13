/**
 * @module domains/music/utils/playlist-href/util
 * @remarks Single switch point for the link to a playlist: the approved route
 * is `/playlists/:id/:slug`.
 */
import { slugify } from '@shared/utils/string/slugify-util'

/** Slug used when the name has no letters or digits. */
const FALLBACK_SLUG = 'playlist'

/** Fields of a playlist needed to link to it. */
export interface PlaylistHrefTarget {
  id: number
  title: string
}

/**
 * URL of a playlist page.
 *
 * @example
 * ```typescript
 * buildPlaylistHref({ id: 4, title: 'Endings' }) // '/playlists/4/endings'
 * ```
 */
export const buildPlaylistHref = ({ id, title }: PlaylistHrefTarget): string =>
  `/playlists/${id}/${encodeURIComponent(slugify(title) || FALLBACK_SLUG)}`
