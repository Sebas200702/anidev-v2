/**
 * Says whether a "next episode" card on screen decides what follows an end.
 *
 * @module domains/player/services/end-claim/service
 * @remarks
 * The card waits, asks if the viewer is still there and can be cancelled, so
 * while one is mounted the player does not go on by its own.
 */
let holders = 0

/** A card takes over; call the returned function when it goes away. */
export const claimEnd = (): (() => void) => {
  holders += 1
  let isHeld = true
  return () => {
    if (isHeld) holders -= 1
    isHeld = false
  }
}

export const isEndClaimed = (): boolean => holders > 0
