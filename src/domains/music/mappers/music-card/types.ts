/**
 * @module domains/music/mappers/music-card/types
 * @remarks Input shapes for mapping database music rows into card payloads via
 * the music card mapper.
 */
import type {
  MusicCardAnime,
  MusicCardStream,
} from '@music/types/music-card-types'
import type { MusicArtistDB, MusicDB } from '@music/types/music-db-types'

/** Input for mapping a single music row to a card. */
export interface MapMusicCardInput {
  /** The row; `isPlayable` comes from the list query (absent → playable). */
  music: MusicDB & { isPlayable?: boolean }
  artists: MusicArtistDB[]
  /** Store links, already one per provider and Spotify first (default `[]`). */
  streams?: MusicCardStream[]
  /** First anime the theme belongs to (default `null`). */
  anime?: MusicCardAnime | null
}

/** Input for mapping multiple music rows to cards. */
export interface MapMusicListToCardsInput {
  musicList: MusicDB[]
  artistsByMusicId: Record<number, MusicArtistDB[]>
  /** Store links grouped by music ID (missing ID → `[]`). */
  streamsByMusicId?: Record<number, MusicCardStream[]>
  /** Anime context grouped by music ID (missing ID → `null`). */
  animeByMusicId?: Record<number, MusicCardAnime>
}
