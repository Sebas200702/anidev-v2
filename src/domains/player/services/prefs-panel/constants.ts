/**
 * Constants of the preferences panel service.
 *
 * @module domains/player/services/prefs-panel/constants
 */

/**
 * `window` event that asks the shell to open the panel. Page code outside the
 * player (the site toolbar) dispatches it, so it never imports the player.
 * An optional `detail` carries the section id.
 */
export const OPEN_PREFS_EVENT = 'anidev:player:open-prefs'
