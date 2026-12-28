/**
 * Loads what a song is related to: its anime, the anime's themes, the
 * credited artist and the artist's songs.
 *
 * @module domains/music/utils/load-song-page/relations
 * @remarks Two serial stages at most: the first-anime lookup, the artist
 * record and the artist's songs start together, and only the anime's themes
 * wait for the first anime. Every lookup is optional: a failure drops that
 * part instead of failing the page.
 */
import { markLoadFailure } from '@lib/observability/load-failure'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { getMusicByAnimeId } from '@music/services/anime-music'
import { artistDetailService } from '@music/services/artist-detail'
import type { ArtistDetail, MusicCard, MusicDetails } from '@music/types'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import {
  buildArtistSlug,
  buildArtistTabHref,
} from '@music/utils/artist-page-tab'
import { buildCatalogHref } from '@utils/entity-route'
import { ARTIST_SONGS_LIMIT } from './constants'

/** The song's first anime. */
export interface SongAnime {
  malId: number
  title: string
  href: string
}

/** The song's anime, the anime's themes, the artist and the artist's songs. */
export interface SongRelations {
  anime?: SongAnime
  themes: AnimeThemeWithCredits[]
  artist: ArtistDetail | null
  artistHref?: string
  songs: MusicCard[]
}

/** A lookup that may fail without failing the page. */
const optional = <T>(task: Promise<T>): Promise<T | null> =>
  task.catch((error) => {
    markLoadFailure(error)
    return null
  })

const loadSongs = (artistId: number): Promise<MusicCard[]> =>
  artistDetailService
    .getSongs(artistId, { page: 1, limit: ARTIST_SONGS_LIMIT })
    .then(({ value }) => value.list)

/** The song's first anime, then that anime's themes. */
const loadAnimeSide = async (musicId: number) => {
  const [first] = await animeMusicRepository
    .findFirstAnimeByMusicIds([musicId])
    .catch((error) => {
      markLoadFailure(error)
      return []
    })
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

/** Anime, themes, artist and the artist's songs of a song, in two stages. */
export const loadSongRelations = async (
  musicId: number,
  details: MusicDetails
): Promise<SongRelations> => {
  const artistId = details.artist.find(({ id }) => id !== undefined)?.id
  const [{ anime, themes }, artist, songs] = await Promise.all([
    loadAnimeSide(musicId),
    artistId
      ? optional(
          artistDetailService.getDetail(artistId).then(({ value }) => value)
        )
      : null,
    artistId ? optional(loadSongs(artistId)) : null,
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
    songs: songs ?? [],
  }
}
