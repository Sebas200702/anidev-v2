/**
 * @module domains/music/services/music-sources/types
 * @remarks Playable source shape served by `GET /api/music/:id/sources`.
 */

/** One playable audio/video file of a music track. */
export interface MusicSource {
  provider: string
  audioUrl?: string
  videoUrl?: string
  resolution?: string
  versionId?: number
  version?: number
  durationMs?: number
}

/** Source shape returned by the scraper (`kind` tells full tracks from clips). */
export interface ScraperMusicSource extends MusicSource {
  kind?: 'full' | 'clip'
}
