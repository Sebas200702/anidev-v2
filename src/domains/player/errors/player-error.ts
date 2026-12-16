/**
 * Client-side error of the unified player and its factories.
 *
 * @module domains/player/errors/player-error
 * @remarks
 * The player runs in the browser, so these errors stay free of the server
 * error stack (`@shared/errors` pulls logging and Sentry in).
 */

/** Stable codes of the player errors. */
export type PlayerErrorCode =
  | 'PLAYER_UNSUPPORTED_ENGINE'
  | 'PLAYER_UNPLAYABLE_ITEM'
  | 'PLAYER_SOURCES_EXHAUSTED'

/** Error raised by the player core, carrying a stable `code`. */
export class PlayerError extends Error {
  /**
   * @param code - Stable error code
   * @param message - Developer-facing message (never shown to users)
   * @param meta - Optional structured context
   */
  constructor(
    readonly code: PlayerErrorCode,
    message: string,
    readonly meta?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'PlayerError'
  }
}

/**
 * Creates the error for a media kind that has no engine yet.
 *
 * @param kind - The media kind that was requested
 * @example
 * throw unsupportedEngine('manga')
 */
export const unsupportedEngine = (kind: string): PlayerError =>
  new PlayerError('PLAYER_UNSUPPORTED_ENGINE', `No engine for ${kind}`, {
    kind,
  })

/**
 * Creates the error for an item whose media cannot be played.
 *
 * @param uid - Queue uid of the item
 */
export const unplayableItem = (uid: string): PlayerError =>
  new PlayerError('PLAYER_UNPLAYABLE_ITEM', `Item ${uid} is unplayable`, {
    uid,
  })

/**
 * Creates the error for an episode whose every source failed (or that has
 * none). Developer-facing: users only see a generic retry state.
 *
 * @param uid - Queue uid of the item
 */
export const sourcesExhausted = (uid: string): PlayerError =>
  new PlayerError('PLAYER_SOURCES_EXHAUSTED', `Every source of ${uid} failed`, {
    uid,
  })
