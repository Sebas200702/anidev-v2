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
