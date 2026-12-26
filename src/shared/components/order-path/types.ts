/**
 * Props contract of the order path.
 *
 * @module shared/components/order-path/types
 */

/** One title of the path. */
export interface OrderPathEntry {
  position: number
  href: string
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  imageUrl: string
  /** `Manga · 2004 · 24 vol`. */
  meta: string
  isCurrent: boolean
}
