/**
 * Rich metadata a cast receiver shows.
 *
 * @module domains/player/types/cast-metadata
 */
/**
 * Rich description of the media a receiver shows while loading and playing.
 * `images` are ordered poster-first, relative or absolute URLs.
 */
export type CastMetadata =
  | {
      kind: 'episode'
      seriesTitle: string
      episode?: number
      episodeTitle?: string
      images: string[]
    }
  | {
      kind: 'music'
      title: string
      artist?: string
      /** Anime the theme belongs to. */
      album?: string
      images: string[]
    }
  | {
      kind: 'manga'
      title: string
      subtitle?: string
      images: string[]
    }

/** The episode behind a cast, for the facts the TV screen shows. */
export interface CastTvRef {
  malId: number
  number: number
  durationSeconds?: number
  /** WebVTT storyboard of the playing source, for the seek preview. */
  storyboardUrl?: string
}
