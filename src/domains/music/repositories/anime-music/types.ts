/**
 * @module domains/music/repositories/anime-music/types
 * @remarks Row shapes returned by the anime-music repository.
 */

/**
 * First anime of a theme (`anime_music` → `anime`), keyed by its music ID.
 *
 * @see {@link animeMusicRepository.findFirstAnimeByMusicIds}
 */
export type MusicFirstAnimeDB = {
  musicId: number
  malId: number
  title: string
}

/**
 * An anime a theme belongs to, with where the theme sits in it.
 *
 * @see {@link animeMusicRepository.findAnimeByMusicId}
 */
export type MusicAnimeDB = {
  malId: number
  title: string
  titleJapanese: string | null
  type: string | null
  episodeCount: number | null
  year: number | null
  season: string | null
  sequence: number | null
  /** Free text MAL stores for the episodes where the theme plays. */
  episodes: string | null
}
