/**
 * Loads what a song is related to: its anime, the anime's themes, the
 * credited artist and the artist's songs.
 *
 * @module domains/music/utils/load-song-page/relations
 * @remarks Two serial stages at most: the first-anime lookup, the artist
 * record and the artist's songs start together, and only the anime's themes
 * (plus an optional extra anime lookup) wait for the first anime. Every
 * lookup is optional: a failure drops that part instead of failing the page.
 */
import type { ArtistSong } from '@music/mappers/song-page-blocks'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { getMusicByAnimeId } from '@music/services/anime-music'
import { artistDetailService } from '@music/services/artist-detail'
import type { ArtistDetail, MusicDetails } from '@music/types'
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
export interface SongRelations<E = undefined> {
  anime?: SongAnime
  themes: AnimeThemeWithCredits[]
  artist: ArtistDetail | null
  artistHref?: string
  songs: ArtistSong[]
  /** What `withAnime` loaded for the anime; absent without an anime. */
  animeExtra?: E
}

/** Options of {@link loadSongRelations}. */
export interface SongRelationsOptions<E> {
  /** Reads the artist's songs; defaults to a short card list. */
  loadSongs?: (artistId: number) => Promise<ArtistSong[]>
  /** Extra anime lookup, run beside the themes once the anime is known. */
  withAnime?: (malId: number) => Promise<E>
}

/** A lookup that may fail without failing the page. */
const optional = <T>(task: Promise<T>): Promise<T | null> =>
  task.catch(() => null)

const defaultSongs = (artistId: number): Promise<ArtistSong[]> =>
  artistDetailService
    .getSongs(artistId, { page: 1, limit: ARTIST_SONGS_LIMIT })
    .then(({ value }) =>
      value.list.map(({ id, title, coverUrl }) => ({ id, title, coverUrl }))
    )

/** The song's first anime, then its themes and the extra lookup together. */
const loadAnimeSide = async <E>(
  musicId: number,
  withAnime?: (malId: number) => Promise<E>
) => {
  const [first] = await animeMusicRepository
    .findFirstAnimeByMusicIds([musicId])
    .catch(() => [])
  if (!first) return { anime: undefined, themes: null, extra: undefined }
  const anime = {
    malId: first.malId,
    title: first.title,
    href: buildCatalogHref('anime', first.malId, first.title),
  }
  const [themes, extra] = await Promise.all([
    optional(getMusicByAnimeId(anime.malId).then(({ value }) => value)),
    withAnime ? optional(withAnime(anime.malId)) : null,
  ])
  return { anime, themes, extra: extra ?? undefined }
}

/** Anime, themes, artist and the artist's songs of a song, in two stages. */
export const loadSongRelations = async <E = undefined>(
  musicId: number,
  details: MusicDetails,
  { loadSongs = defaultSongs, withAnime }: SongRelationsOptions<E> = {}
): Promise<SongRelations<E>> => {
  const artistId = details.artist.find(({ id }) => id !== undefined)?.id
  const [{ anime, themes, extra }, artist, songs] = await Promise.all([
    loadAnimeSide(musicId, withAnime),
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
    ...(extra === undefined ? {} : { animeExtra: extra as E }),
  }
}
