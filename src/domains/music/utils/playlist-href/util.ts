/**
 * @module domains/music/utils/playlist-href/util
 * @remarks Single switch point for the link to a playlist. The playlist page
 * does not exist yet, so no link is rendered. When `/playlists/:id/:slug`
 * ships, return that path here and every playlist mention gains the link.
 */

/** Fields of a playlist needed to link to it. */
export interface PlaylistHrefTarget {
  id: number
  title: string
}

/** URL of a playlist page, or `undefined` while the page does not exist. */
export const buildPlaylistHref = (
  _target: PlaylistHrefTarget
): string | undefined => undefined
