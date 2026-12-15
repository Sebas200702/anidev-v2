/**
 * Loads what the song page shows beside the player.
 *
 * @module domains/music/utils/load-song-page/util
 */
import { buildCatalogHref } from '@utils/entity-route'
import { buildMediaUrl } from '@media/mappers/media-url'
import { MUSIC_COVER_WIDTH } from '@music/constants'
import { mapSongPageBlocks } from '@music/mappers/song-page-blocks'
import type { SongPageBlocks } from '@music/mappers/song-page-blocks'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { getMusicByAnimeId } from '@music/services/anime-music'
import { artistDetailService } from '@music/services/artist-detail'
import type { MusicDetails } from '@music/types'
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

const coverFor = (musicId: number, width: number) =>
  buildMediaUrl({ entity: 'music', type: 'cover', entity_id: musicId, width })

/** The song's first anime and that anime's themes. */
const loadAnimeAndThemes = async (musicId: number) => {
  const [first] = await animeMusicRepository
    .findFirstAnimeByMusicIds([musicId])
    .catch(() => [])
  if (!first) return { anime: undefined, themes: null }
  const anime = {
    malId: first.malId,
    title: first.title,
    href: buildCatalogHref('anime', first.malId, first.title),
  }
  const themes = await optional(
    getMusicByAnimeId(anime.malId).then(({ value }) => value)
  )
  return { anime, themes }
}

/**
 * Anime, its themes, the artist record and the artist's songs of a song.
 *
 * @remarks Every lookup is optional: a failure drops that part (no neighbour
 * cards, no artist card) instead of failing the page.
 */
export const loadSongPage = async (
  musicId: number,
  details: MusicDetails
): Promise<SongPageData> => {
  const credited = details.artist.find(({ id }) => id !== undefined)
  const artistId = credited?.id
  const [{ anime, themes }, artist, songs] = await Promise.all([
    // The artist lookups start with the anime one; only the themes wait for it.
    loadAnimeAndThemes(musicId),
    artistId
      ? optional(
          artistDetailService.getDetail(artistId).then(({ value }) => value)
        )
      : null,
    artistId
      ? optional(
          artistDetailService
            .getSongs(artistId, { page: 1, limit: ARTIST_SONGS_LIMIT })
            .then(({ value }) => value.list)
        )
      : null,
  ])
  const coverUrl = coverFor(musicId, MUSIC_COVER_WIDTH)
  const blocks = mapSongPageBlocks({
    musicId,
    title: details.title,
    typeCode: details.typeCode,
    artistNames: details.artist.map(({ name }) => name).join(', '),
    coverUrl,
    versions: details.versions.length,
    anime,
    themes: themes ?? [],
    coverFor: (id) => coverFor(id, NAV_COVER_WIDTH),
    artist,
    artistHref: artist
      ? buildArtistTabHref({
          id: artist.id,
          slug: buildArtistSlug(artist.name),
          tab: 'overview',
        })
      : undefined,
    artistSongs: (songs ?? []).map(({ id, title, coverUrl: cover }) => ({
      id,
      title,
      coverUrl: cover,
    })),
  })
  return { blocks, anime, coverUrl }
}
