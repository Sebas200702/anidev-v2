/**
 * @module domains/music/services/music-like/types
 * @remarks Results of the song like service.
 */

/** Answer of a like or unlike: the state after the change. */
export interface MusicLikeResult {
  musicId: number
  liked: boolean
  likeCount: number
}

/** What the song page shows about likes. */
export interface MusicLikeState {
  likeCount: number
  isLiked: boolean
}
