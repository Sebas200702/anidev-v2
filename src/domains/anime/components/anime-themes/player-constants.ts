/**
 * Constants of the theme preview player.
 *
 * @module domains/anime/components/anime-themes/player-constants
 * @remarks
 * Kept apart from `constants.ts` (store icons) so the client script does not
 * pull the icon components into its bundle.
 */

/** Selector of the play buttons the delegated click listener handles. */
export const PLAY_SELECTOR = '[data-theme-play]'

/** Seconds in a minute, for the `m:ss` playback clock. */
export const SECONDS_PER_MINUTE = 60
