/**
 * Prop types of the card tile.
 *
 * @module shared/components/card-tile/types
 */

export interface CardTileProps {
  title: string
  /** English and Japanese titles for the title language preference. */
  titleEnglish?: string | null
  titleJapanese?: string | null
  /** Without one the tile is not a link. */
  href?: string
  /** Page the title alone links to, on a tile without `href`. */
  titleHref?: string
  /** Accessible name of the link, when the title is not enough. */
  label?: string
  /** Mono line under the title. */
  meta?: string | null
  /** Shape of the art: 2:3 (default), 1:1 or 16:9. */
  shape?: 'portrait' | 'square' | 'wide'
  /** Draws the art as a book, with the title lettered on its spine. */
  volume?: boolean
  class?: string
  'data-format'?: string
}
