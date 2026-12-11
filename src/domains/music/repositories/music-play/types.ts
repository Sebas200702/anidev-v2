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

/** What one user's plays of one track add up to. */
export interface PlayStat {
  id: number
  /** All-time plays. */
  total: number
  /** Plays since the cut-off the query was given. */
  recent: number
  lastPlayedAt: Date
}
