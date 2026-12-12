/**
 * Types of the paged manga engine.
 *
 * @module domains/player/engines/manga/types
 */

/** How pages are laid out. */
export type ReadingMode = 'single' | 'double' | 'vertical' | 'horizontal'

/** Reading direction; `vertical` is the webtoon strip. */
export type ReadingDirection = 'rtl' | 'ltr' | 'vertical'

/** Layout state the reader UI renders from. */
export interface ReadingState {
  mode: ReadingMode
  direction: ReadingDirection
}
