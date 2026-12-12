/**
 * Shapes of the timeline preview (E10).
 *
 * @module domains/player/engines/episode/previews/types
 */

/** One storyboard frame: a rectangle of a sprite image for a time range. */
export interface StoryboardCue {
  start: number
  end: number
  /** Absolute URL of the sprite image. */
  url: string
  x: number
  y: number
  width: number
  height: number
}

/** A source a hidden video can open for previews. */
export interface PreviewVideo {
  url: string
  format: string
}

/** Where previews come from. */
export type PreviewSource =
  | { kind: 'storyboard'; cues: StoryboardCue[] }
  | { kind: 'video'; video: PreviewVideo }
  | { kind: 'none' }

/** Inputs of `choosePreviewSource`. */
export interface PreviewChoiceInput {
  cues: StoryboardCue[]
  video?: PreviewVideo
  /** The browser asked to save data: no second video is opened. */
  isDataSaver?: boolean
}
