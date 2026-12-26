/**
 * Which of the room's veils may cover the picture.
 *
 * @module domains/party/components/RoomStage/veil
 */

/**
 * Drops "waiting for everyone" when this device's player failed: its own
 * "Couldn't play" card and Retry button are under the veil and must be seen.
 */
export const visibleKind = <K extends string>(
  kind: K,
  localStatus: string
): K | 'playing' =>
  kind === 'loading' && localStatus === 'error' ? 'playing' : kind
