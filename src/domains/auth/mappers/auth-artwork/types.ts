/**
 * @module domains/auth/mappers/auth-artwork/types
 */

/** One background of the sign-in pages and the anime it comes from. */
export interface AuthArtworkSlide {
  title: string
  href: string
  bannerUrl: string
  posterUrl: string
  /** Absent when the anime is unrated. */
  score?: string
  /** Broadcast period, `Fall 2023`. */
  season?: string
}
