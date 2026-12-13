/**
 * Shapes of the subtitle cue layout.
 *
 * @module domains/player/utils/subtitle-cues/types
 */

/** The part of a `VTTCue` the renderer reads. */
export interface CueLike {
  text: string
  line: 'auto' | number
  snapToLines: boolean
  position: 'auto' | number
  /** Box width, percent of the video width. */
  size: number
  align: string
}

/** A piece of cue text with its inline style. */
export interface CueRun {
  text: string
  isItalic: boolean
  isBold: boolean
  isUnderline: boolean
}

/** One laid-out cue. */
export interface CueLayout {
  lines: CueRun[][]
  textAlign: 'left' | 'center' | 'right'
  /** Box width, percent of the video width. */
  width: number
  /** Box left edge, percent of the video width. */
  left: number
  /** Edge the box is anchored to and its offset in percent of the height. */
  anchor: { edge: 'top' | 'bottom'; offset: number }
}

/** Result of `layoutCues`. */
export interface LaidOutCues {
  stacked: CueLayout[]
  placed: CueLayout[]
}
