/**
 * Published-playlists section of the all-catalogs search.
 *
 * @module domains/search/services/catalog-search-all/playlists
 */
import { SEARCH_ALL_PLAYLISTS_WINDOW } from '@search/constants'
import type { PlaylistsSearchGroup } from '@search/schemas/catalog-search-all-schema'
import { mapPlaylist } from '@user/mappers/playlist'
import { playlistRepository } from '@user/repositories/playlist'
import { getMatchScore } from '@search/utils/search-rows'
import { logger } from '@utils/logger-util'

/** A failed playlists search (the other sections still render). */
const failedGroup = (): PlaylistsSearchGroup => ({
  type: 'playlists',
  list: [],
  total: 0,
  error: true,
})

/**
 * Top published playlists for `q`, closest name first.
 *
 * @remarks
 * Only `published` playlists are read (never unlisted or private). The
 * repository returns the most-liked window; it is re-ranked by name match
 * (exact › prefix › word › contains, ties keep the likes order) like the
 * other catalogs, then cut to `limit`. Not cached: a playlist that is
 * unpublished must disappear at once. A failure becomes an `error` section.
 */
export const searchPlaylistsGroup = async (
  q: string,
  limit: number
): Promise<PlaylistsSearchGroup> => {
  try {
    const rows = await playlistRepository.findPublished({
      query: q,
      sort: 'likes',
      limit: SEARCH_ALL_PLAYLISTS_WINDOW,
      offset: 0,
    })
    const list = rows
      .map((row) => ({
        card: mapPlaylist(row),
        score: getMatchScore(q, {
          id: String(row.id),
          type: 'music',
          title: row.name,
          meta: '',
          thumb: 'square',
          href: '',
        }),
      }))
      .toSorted((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ card }) => card)
    return { type: 'playlists', list, total: rows.length, error: false }
  } catch (reason) {
    logger.warn({ err: reason }, 'search all: playlists failed')
    return failedGroup()
  }
}
