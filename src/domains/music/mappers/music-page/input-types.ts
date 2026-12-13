/**
 * @module domains/music/mappers/music-page/input-types
 * @remarks Rows the page service reads and hands to the song page mapper.
 */
import type { MusicAnimeDB } from '@music/repositories/anime-music/types'
import type { MusicLikeState } from '@music/services/music-like/types'
import type { MusicLyrics } from '@music/services/music-lyrics/types'
import type { MusicCard } from '@music/types/music-card-types'
import type {
  AnimeThemeWithCredits,
  MusicDB,
} from '@music/types/music-db-types'
import type { MusicDetails } from '@music/types/music-details-types'

/** A playlist that holds the song, as the user domain describes it. */
export interface MusicPlaylistRow {
  id: number
  name: string
  ownerKind: 'user' | 'system'
  trackCount: number
}

/** Everything the page service reads, before mapping. */
export interface MapMusicPageInput {
  details: MusicDetails
  music: MusicDB
  anime: MusicAnimeDB[]
  lyrics: MusicLyrics | null
  playCount: number
  like: MusicLikeState
  playlists: MusicPlaylistRow[]
  /** Songs of the first credited artist that has a MAL id. */
  artistSongs: { list: MusicCard[]; total: number } | null
  /** Themes of the first anime. */
  animeThemes: AnimeThemeWithCredits[] | null
}
