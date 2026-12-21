/**
 * Watch-order entries of a franchise (its sequel/prequel chain).
 *
 * @module domains/anime/types/anime-watch-order
 */

/**
 * One entry of a franchise's watch order.
 *
 * @remarks
 * Entries are labeled by premiere (`Spring 2014`) rather than by a
 * "Season N" number: streaming services split and number seasons
 * differently from the catalog, so a date and a position are the only
 * labels that never disagree with what the viewer sees elsewhere.
 */
export interface AnimeWatchOrderEntry {
  /** 1-based place in the watch order. */
  position: number
  malId: number
  title: string
  /** English title, when it differs from `title`. */
  titleEnglish: string | null
  /** Japanese title, when it differs from `title`. */
  titleJapanese?: string | null
  /** `TV`, `Movie`, `OVA`…; `null` when unknown. */
  type: string | null
  episodes: number | null
  status: string | null
  /** `Spring 2014`, `2014` or `null` when undated. */
  premiered: string | null
  smallImageUrl: string
  /** Detail page of the entry. */
  href: string
  /** The entry the viewer is on. */
  isCurrent: boolean
}
