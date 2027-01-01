/**
 * Types of {@link TvCard}.
 *
 * @module domains/tv/components/tv-card/types
 */
export interface TvCardProps {
  href: string
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  imageUrl: string
  /** Line under the title. */
  meta?: string
  /**
   * `poster` (2:3), `square` (the cover of a song) or `wide` (16:9, with a
   * progress bar).
   */
  shape?: 'poster' | 'square' | 'wide'
  /** Share watched, 0 to 100; only drawn on a wide card. */
  percent?: number
  /** Posters of the first screen load at once. */
  isEager?: boolean
  /** Fill the grid cell instead of the fixed width of a rail. */
  isFluid?: boolean
}
