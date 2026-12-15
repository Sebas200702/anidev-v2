/**
 * Loads what the song page shows beside the player.
 *
 * @module domains/music/utils/load-song-page/util
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { MUSIC_COVER_WIDTH } from '@music/constants'
import { mapSongPageBlocks } from '@music/mappers/song-page-blocks'
import type {
  ArtistSong,
  SongPageBlocks,
} from '@music/mappers/song-page-blocks'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { getMusicByAnimeId } from '@music/services/anime-music'
import { artistDetailService } from '@music/services/artist-detail'
import type { ArtistDetail, MusicDetails } from '@music/types'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import {
  buildArtistSlug,
  buildArtistTabHref,
} from '@music/utils/artist-page-tab'
import { ARTIST_SONGS_LIMIT, NAV_COVER_WIDTH } from './constants'

/** The song page data: blocks plus the anime the dock item needs. */
export interface SongPageData {
  blocks: SongPageBlocks
  anime?: { malId: number; title: string; href: string }
  coverUrl: string
}

/** A lookup that may fail without failing the page. */
const optional = <T>(task: Promise<T>): Promise<T | null> =>
  task.catch(() => null)

/** Cover URL of a song at `width`. */
export const buildSongCoverUrl = (musicId: number, width: number): string =>
  buildMediaUrl({ entity: 'music', type: 'cover', entity_id: musicId, width })

const coverFor = buildSongCoverUrl

/** The song's anime, the anime's themes, the artist and the artist's songs. */
export interface SongRelations {
  anime?: { malId: number; title: string; href: string }
  themes: AnimeThemeWithCredits[]
  artist: ArtistDetail | null
  artistHref?: string
  songs: ArtistSong[]
}

/**
 * Anime, its themes, the artist record and the artist's songs of a song.
 *
 * @remarks Every lookup is optional: a failure drops that part (no neighbour
 * cards, no artist card) instead of failing the page. Shared by the player
 * page and the details page.
 */
export const loadSongRelations = async (
  musicId: number,
  details: MusicDetails,
  songsLimit: number = ARTIST_SONGS_LIMIT
): Promise<SongRelations> => {
  const [first] = await animeMusicRepository
    .findFirstAnimeByMusicIds([musicId])
    .catch(() => [])
  const anime = first
    ? { malId: first.malId, title: first.title, href: `/anime/${first.malId}` }
    : undefined
  const credited = details.artist.find(({ id }) => id !== undefined)
  const artistId = credited?.id
  const [themes, artist, songs] = await Promise.all([
    anime
      ? optional(getMusicByAnimeId(anime.malId).then(({ value }) => value))
      : null,
    artistId
      ? optional(
          artistDetailService.getDetail(artistId).then(({ value }) => value)
        )
      : null,
    artistId
      ? optional(
          artistDetailService
            .getSongs(artistId, { page: 1, limit: songsLimit })
            .then(({ value }) => value.list)
        )
      : null,
  ])
  return {
    anime,
    themes: themes ?? [],
    artist,
    artistHref: artist
      ? buildArtistTabHref({
          id: artist.id,
          slug: buildArtistSlug(artist.name),
          tab: 'overview',
        })
      : undefined,
    songs: (songs ?? []).map(({ id, title, coverUrl }) => ({
      id,
      title,
      coverUrl,
    })),
  }
}

/** Blocks of the song's player page. */
export const loadSongPage = async (
  musicId: number,
  details: MusicDetails
): Promise<SongPageData> => {
  const { anime, themes, artist, artistHref, songs } = await loadSongRelations(
    musicId,
    details
  )
  const coverUrl = coverFor(musicId, MUSIC_COVER_WIDTH)
  const blocks = mapSongPageBlocks({
    musicId,
    title: details.title,
    typeCode: details.typeCode,
    artistNames: details.artist.map(({ name }) => name).join(', '),
    coverUrl,
    versions: details.versions.length,
    anime,
    themes,
    coverFor: (id) => coverFor(id, NAV_COVER_WIDTH),
    artist,
    artistHref,
    artistSongs: songs,
  })
  return { blocks, anime, coverUrl }
}
