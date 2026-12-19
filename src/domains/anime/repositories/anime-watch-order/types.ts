/**
 * Row types of the watch-order repository.
 *
 * @module domains/anime/repositories/anime-watch-order/types
 */

/** One title of a sequel/prequel chain, as the repository returns it. */
export type WatchOrderRow = {
  malId: number
  title: string
  titleEnglish: string | null
  titleJapanese?: string | null
  type: string | null
  episodes: number | null
  status: string | null
  year: number | null
  season: string | null
  /** `timestamptz`; the driver may hand back a `Date` or an ISO string. */
  airedFrom: Date | string | null
}
