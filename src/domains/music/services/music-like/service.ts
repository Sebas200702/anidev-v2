/**
 * @module domains/music/services/music-like/service
 * @remarks Likes on songs. Both writes are idempotent and answer the state the
 * viewer should see after the change; the song must exist.
 */
import { musicNotFound } from '@music/errors'
import { musicRepository } from '@music/repositories/music'
import { musicLikeRepository } from '@music/repositories/music-like'
import type { MusicLikeResult, MusicLikeState } from './types'

const assertMusicExists = async (musicId: number): Promise<void> => {
  if (!(await musicRepository.getMusicById(musicId))) {
    throw musicNotFound(musicId)
  }
}

export const musicLikeService = {
  /**
   * Likes a song as `userId`.
   *
   * @throws {MusicNotFoundError} When the song does not exist
   * @throws {InfraError} On database failure
   */
  async like(userId: string, musicId: number): Promise<MusicLikeResult> {
    await assertMusicExists(musicId)
    await musicLikeRepository.addLike(musicId, userId)
    const likeCount = await musicLikeRepository.countLikes(musicId)
    return { musicId, liked: true, likeCount }
  },

  /**
   * Removes the like of `userId` on a song.
   *
   * @throws {MusicNotFoundError} When the song does not exist
   * @throws {InfraError} On database failure
   */
  async unlike(userId: string, musicId: number): Promise<MusicLikeResult> {
    await assertMusicExists(musicId)
    await musicLikeRepository.removeLike(musicId, userId)
    const likeCount = await musicLikeRepository.countLikes(musicId)
    return { musicId, liked: false, likeCount }
  },

  /**
   * Like count of a song and whether the viewer likes it (`false` for an
   * anonymous viewer, without reading the likes of anyone).
   */
  async getState(
    musicId: number,
    userId: string | null
  ): Promise<MusicLikeState> {
    const [likeCount, isLiked] = await Promise.all([
      musicLikeRepository.countLikes(musicId),
      userId ? musicLikeRepository.hasLiked(musicId, userId) : false,
    ])
    return { likeCount, isLiked }
  },
}
