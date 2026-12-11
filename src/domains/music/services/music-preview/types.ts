/**
 * @module domains/music/services/music-preview/types
 * @remarks Preview shape served by `GET /api/music/:id/preview`.
 */

/** One 30 s preview of a track (try-before-play only, never a player source). */
export interface MusicPreview {
  provider: string
  previewUrl: string
  trackName: string
  artistName: string
  artworkUrl?: string
  durationMs?: number
  matchScore: number
}
