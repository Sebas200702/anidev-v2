/**
 * Types of the music source helpers.
 *
 * @module domains/player/utils/music-source/types
 */

/** Part of a `/sources` row the player reads (never a URL it plays). */
export interface MusicSourceInfo {
  audioUrl?: string
  videoUrl?: string
  resolution?: string
  version?: number
}

/** What identifies one playable file of a track. */
export interface MusicSourceRequest {
  musicId: number
  mode: 'audio' | 'video'
  version?: number
  resolution?: string
}
