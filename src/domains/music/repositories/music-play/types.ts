/**
 * Inputs of the play log.
 *
 * @module domains/music/repositories/music-play/types
 */
import type { MusicPlaySource } from '@music/play-constants'

/** One play to append; `userId` is `null` for anonymous plays. */
export interface NewMusicPlay {
  musicId: number
  userId: string | null
  source: MusicPlaySource
}
