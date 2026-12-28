/**
 * Neutral data of the order list: no domain type reaches it.
 *
 * @module shared/components/order-list/types
 */

/** A work filed under a main title: a side story or an alternative. */
export interface OrderListSide {
  href: string
  title: string
  titleEnglish?: string | null
  imageUrl: string
  /** `Side story · OVA · Fall 2023 · 24 EP`. */
  meta: string
}

/** One main title of the order. */
export interface OrderListEntry {
  href: string
  title: string
  titleEnglish?: string | null
  imageUrl: string
  /** Release year; unknown titles leave the column empty. */
  year?: string
  /** `Spring`, when the catalog dates by season. */
  season?: string
  /** `TV`, `Manga`. */
  type?: string
  /** `28 EP`, `5 VOL`. */
  count?: string
  isCurrent: boolean
  side?: OrderListSide[]
}

/** An entry with what its place in the list decides. */
export interface OrderListRow extends OrderListEntry {
  /** Padded position (`01`). */
  label: string
  /** The row above already printed this year. */
  isRepeatedYear: boolean
}
