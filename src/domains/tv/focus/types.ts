/**
 * Types of the TV focus engine.
 *
 * @module domains/tv/focus/types
 */

/** Where an arrow key points. */
export type Direction = 'up' | 'down' | 'left' | 'right'

/** Edges of an element on screen. */
export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/** Keys of a TV remote, whatever the browser calls them. */
export type TvKey =
  | Direction
  | 'enter'
  | 'back'
  | 'play-pause'
  | 'play'
  | 'pause'
  | 'stop'
  | 'rewind'
  | 'forward'
  | 'next'
  | 'previous'
