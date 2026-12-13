/**
 * Window events the toolbar raises for the persistent player shell.
 *
 * @module shared/components/toolbar/events
 * @remarks
 * The toolbar is vanilla and lives outside the player, so it asks through
 * `window` instead of importing player code (same pattern as the prefs panel).
 */

/** Play / pause the current item. */
export const TOOLBAR_PLAY_EVENT = 'anidev:toolbar:play'
