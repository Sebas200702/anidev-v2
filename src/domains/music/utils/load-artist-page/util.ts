/**
 * SSR loader of the lists of the `/artist/[id]/[slug]` page.
 *
 * @module domains/music/utils/load-artist-page/util
 */
import { personService } from '@people/services/person'
import { mapSearchResultRows } from '@search/mappers/search-result-row'
import { artistDetailService } from '@music/services/artist-detail'
import { artistMediaService } from '@music/services/artist-media'
import type { ArtistDetail } from '@music/types'
import {
  ARTIST_OVERVIEW_LIMITS,
  ARTIST_PAGE_SIZES,
  type ArtistTab,
} from '@music/utils/artist-page-tab'
import { markRejected } from '@lib/observability/load-failure'
import { logger } from '@utils/logger-util'
import type { ArtistList, ArtistPageSections } from './types'

const settle = <T>(result: PromiseSettledResult<T>, section: string) => {
  if (result.status === 'fulfilled') return result.value
  logger.warn({ err: result.reason, section }, 'artist section unavailable')
  return null
}

const toList = <T>({
  value: { list, total },
}: {
  value: { list: T[]; total: number }
}): ArtistList<T> => ({ items: list, total })

/** Page request of a list: the active tab's page, or the overview head. */
const getRequest = (
  tab: ArtistTab,
  list: keyof typeof ARTIST_PAGE_SIZES,
  page: number,
  size?: number
) =>
  tab === list
    ? { page, limit: size ?? ARTIST_PAGE_SIZES[list] }
    : { page: 1, limit: ARTIST_OVERVIEW_LIMITS[list] }

/** Songs/anime tabs only show the voice-role count in the nav. */
const voicesRequest = (
  tab: ArtistTab,
  page: number,
  isOverview: boolean,
  size?: number
) =>
  isOverview || tab === 'voices'
    ? getRequest(tab, 'voices', page, size)
    : { page: 1, limit: 1 }

const skip = Promise.resolve(null)

/**
 * Loads the lists the active tab shows (plus the voice-role total and the
 * images every tab needs for its nav counts).
 *
 * @param artist - The resolved artist
 * @param tab - Active tab
 * @param page - `?page=` of a full tab (1 on the overview)
 * @returns The sections; a failed secondary source is logged and `null`
 *
 * @remarks
 * Overview loads the head of each list; a full tab loads its own page plus
 * the other counts already on `artist`. Voice roles exist only for artists
 * linked to a staff row.
 */
export const loadArtistPage = async (
  artist: ArtistDetail,
  tab: ArtistTab,
  page: number,
  size?: number
): Promise<ArtistPageSections> => {
  const isOverview = tab === 'overview'
  const needsSongs = isOverview || tab === 'songs'
  const needsAnime = isOverview || tab === 'anime'
  const results = await Promise.allSettled([
    needsSongs
      ? artistDetailService.getSongs(
          artist.id,
          getRequest(tab, 'songs', page, size)
        )
      : skip,
    needsAnime
      ? artistDetailService.getAnime(
          artist.id,
          getRequest(tab, 'anime', page, size)
        )
      : skip,
    artist.malId === null
      ? skip
      : personService.getVoices(
          artist.malId,
          voicesRequest(tab, page, isOverview, size)
        ),
    artistMediaService.getGallery(artist.id),
  ])
  markRejected(results)
  const [songs, anime, voices, media] = results
  const loadedSongs = settle(songs, 'songs')
  const loadedAnime = settle(anime, 'anime')
  const loadedVoices = settle(voices, 'voices')
  const loadedMedia = settle(media, 'media')
  return {
    songs: loadedSongs
      ? {
          items: mapSearchResultRows({
            type: 'music',
            list: loadedSongs.value.list,
            total: loadedSongs.value.total,
          }),
          total: loadedSongs.value.total,
        }
      : null,
    anime: loadedAnime ? toList(loadedAnime) : null,
    voices: loadedVoices ? toList(loadedVoices) : null,
    media: loadedMedia?.value ?? null,
  }
}
