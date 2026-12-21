/**
 * Shapes of the crowd scene-indexing contributor (S29 contract).
 *
 * @module domains/player/scene-contribute/types
 */

/** A media range the server still wants hashes for. */
export interface WantedRange {
  startMs: number
  endMs: number
}

/** `data` of `POST /api/scene/contribute/session`. */
export interface SceneSession {
  /** `null`: disabled, flagged IP or nothing wanted; the client does nothing. */
  token: string | null
  wanted: WantedRange[]
  fps: number
  expiresAt: number | null
}

/** One hashed frame: media time and pHash/dHash as 16 hex chars. */
export interface SceneFrameHash {
  t: number
  p: string
  d: string
}

/** One contiguous range of hashed frames (a batch body minus the token). */
export interface SceneBatch {
  startMs: number
  endMs: number
  frames: SceneFrameHash[]
}

/** The playing episode source the contributor works on. */
export interface ContributeTarget {
  animeId: number
  episode: number
  sourceId: string
  url: string
  format: string
  durationMs: number
}

/** Pointer class sent to the session route (drives fps and capture mode). */
export type ContributeDevice = 'fine' | 'coarse'
