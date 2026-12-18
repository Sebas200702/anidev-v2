/**
 * The parental floor on the device's own entries.
 *
 * @module domains/search/components/continue-shelf/parental
 * @remarks
 * The account list is already filtered by the server. Entries that only
 * exist on this device are checked here against the genres of the title (the
 * same lists the `safe` catalog uses) and hidden, never deleted: when the
 * filter is off they show again.
 */
import { ADULT_GENRES } from '@anime/constants/search'
import { ADULT_MANGA_GENRES } from '@manga/constants'

/**
 * Whether the parental filter applies. The `safe` floor is the site's
 * standing rule, so it is on; this is the one place a future switch plugs in.
 */
export const isParentalFilterOn = (): boolean => true

/** `true` when the genres make an anime (`anime`) or manga adult. */
export const hasAdultGenre = (
  kind: 'anime' | 'manga',
  genres: readonly string[]
): boolean => {
  const adult: readonly string[] =
    kind === 'anime' ? ADULT_GENRES : ADULT_MANGA_GENRES
  return genres.some((genre) => adult.includes(genre))
}
