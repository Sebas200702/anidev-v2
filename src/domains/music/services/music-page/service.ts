/**
 * @module domains/music/services/music-page/service
 * @remarks Reads everything a song page shows and hands it to the mapper. The
 * song itself (detail and row) is required; every other block is optional and
 * degrades to empty when its source fails, so one slow or broken source never
 * takes the page down.
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import { musicNotFound } from '@music/errors'
import {
  mapMusicPage,
  type MusicPageData,
  type MusicPlaylistRow,
} from '@music/mappers/music-page'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicRepository } from '@music/repositories/music'
import { musicPlayRepository } from '@music/repositories/music-play'
import { getMusicByAnimeId } from '@music/services/anime-music'
import { musicService } from '@music/services/music'
import { musicLikeService } from '@music/services/music-like'
import { musicListService } from '@music/services/music-list'
import { musicLyricsService } from '@music/services/music-lyrics'
import { playlistService } from '@user/services/playlist'
import { logger } from '@utils/logger-util'
import { MUSIC_PAGE_ARTIST_FETCH } from './constants'

/** Awaits an optional block; on failure logs and answers `fallback`. */
const settle = async <T>(
  block: string,
  work: () => Promise<T>,
  fallback: T
): Promise<T> => {
  try {
    return await work()
  } catch (error) {
    logger.warn({ err: error, block }, 'Song page block degraded')
    return fallback
  }
}

export const musicPageService = {
  /**
   * Loads and maps a song page.
   *
   * @param musicId - Internal music identifier
   * @param viewerId - Signed-in user id, or `null` (decides the like state)
   * @returns `{ value, isStale }`; stale when the song detail came from the
   * last-known-good copy
   * @throws {MusicNotFoundError} When the song does not exist or is hidden by
   * the parental floor
   * @throws {InfraError} When the song itself cannot be read
   * @example
   * ```typescript
   * const { value: page } = await musicPageService.getMusicPage(12476, null)
   * ```
   */
  async getMusicPage(
    musicId: number,
    viewerId: string | null
  ): Promise<StaleResult<MusicPageData>> {
    const [{ value: details, isStale }, music] = await Promise.all([
      musicService.getMusicDetailsById(musicId),
      musicRepository.getMusicById(musicId),
    ])
    if (!music) throw musicNotFound(musicId)

    const [anime, lyrics, playCount, like, playlists] = await Promise.all([
      settle(
        'anime',
        () => animeMusicRepository.findAnimeByMusicId(musicId),
        []
      ),
      settle('lyrics', () => musicLyricsService.getStoredLyrics(musicId), null),
      settle('plays', () => musicPlayRepository.countPlays(musicId), 0),
      settle('likes', () => musicLikeService.getState(musicId, viewerId), {
        likeCount: 0,
        isLiked: false,
      }),
      settle<MusicPlaylistRow[]>(
        'playlists',
        () => playlistService.listPublishedContaining(musicId),
        []
      ),
    ])

    const artistId = details.artist.find(({ malId }) => malId > 0)?.malId
    const animeId = anime[0]?.malId
    const [artistSongs, animeThemes] = await Promise.all([
      artistId
        ? settle(
            'artist-songs',
            async () =>
              (
                await musicListService.getMusicList(MUSIC_PAGE_ARTIST_FETCH, {
                  artistIds: [artistId],
                })
              ).value,
            null
          )
        : null,
      animeId
        ? settle(
            'anime-themes',
            async () => (await getMusicByAnimeId(animeId)).value,
            null
          )
        : null,
    ])

    const value = mapMusicPage({
      details,
      music,
      anime,
      lyrics,
      playCount,
      like,
      playlists,
      artistSongs,
      animeThemes,
    })
    return { value, isStale }
  },
}
