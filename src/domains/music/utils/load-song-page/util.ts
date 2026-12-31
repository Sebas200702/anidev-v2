/**
 * Loads what the song page shows beside the player.
 *
 * @module domains/music/utils/load-song-page/util
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { MUSIC_COVER_WIDTH } from '@music/constants'
import {
  mapSongPageBlocks,
  type SongPageBlocks,
} from '@music/mappers/song-page-blocks'
import type { MusicDetails } from '@music/types'
import { NAV_COVER_WIDTH } from './constants'
import { loadSongRelations, type SongAnime } from './relations'
import type { Locale } from '@shared/i18n/locales'

/** The song page data: blocks plus the anime the dock item needs. */
export interface SongPageData {
  blocks: SongPageBlocks
  anime?: SongAnime
  coverUrl: string
}

/** Cover URL of a song at `width`. */
export const buildSongCoverUrl = (musicId: number, width: number): string =>
  buildMediaUrl({ entity: 'music', type: 'cover', entity_id: musicId, width })

/**
 * Blocks of the song's player page.
 *
 * @remarks Every lookup is optional (see {@link loadSongRelations}): a failure
 * drops that part (no neighbour cards, no artist card) instead of failing the
 * page.
 */
export const loadSongPage = async (
  musicId: number,
  details: MusicDetails,
  locale?: Locale
): Promise<SongPageData> => {
  const { anime, themes, artist, artistHref, songs } = await loadSongRelations(
    musicId,
    details
  )
  const coverUrl = buildSongCoverUrl(musicId, MUSIC_COVER_WIDTH)
  const blocks = mapSongPageBlocks({
    musicId,
    title: details.title,
    typeCode: details.typeCode,
    artistNames: details.artist.map(({ name }) => name).join(', '),
    coverUrl,
    versions: details.versions.length,
    album: details.album,
    releaseDate: details.releaseDate,
    anime: anime && {
      ...anime,
      imageUrl: buildMediaUrl({
        entity: 'anime',
        entity_id: anime.malId,
        type: 'poster',
        size: 'small',
        source: 'myanimelist',
      }),
    },
    themes,
    coverFor: (id) => buildSongCoverUrl(id, NAV_COVER_WIDTH),
    artist,
    artistHref,
    artistSongs: songs,
    locale,
  })
  return { blocks, anime, coverUrl }
}
