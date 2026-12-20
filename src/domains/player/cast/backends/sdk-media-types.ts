/**
 * Typings of the Cast Web Sender media objects (metadata, tracks, requests).
 *
 * @module domains/player/cast/backends/sdk-media-types
 */

interface Metadata {
  title?: string
  subtitle?: string
  images?: unknown[]
}

/** `chrome.cast.media.Track`. */
export interface TrackLike {
  trackContentId?: string
  trackContentType?: string
  subtype?: string
  name?: string
  language?: string
}

/** `chrome.cast.media.TextTrackStyle`. */
export interface TextTrackStyleLike {
  fontScale?: number
  foregroundColor?: string
  backgroundColor?: string
  edgeType?: string
  edgeColor?: string
  fontGenericFamily?: string
}

/** `chrome.cast.media.MediaInfo`. */
export interface MediaInfoLike {
  tracks?: TrackLike[]
  streamType?: string
  metadata?: Metadata
  textTrackStyle?: TextTrackStyleLike
  /** Container of HLS audio segments; the receiver assumes packed AAC. */
  hlsSegmentFormat?: string
  /** Container of HLS video segments. */
  hlsVideoSegmentFormat?: string
}

/** `chrome.cast.media.LoadRequest`. */
export interface LoadRequestLike {
  currentTime?: number
  autoplay?: boolean
  activeTrackIds?: number[]
  playbackRate?: number
}

export type { Metadata }
