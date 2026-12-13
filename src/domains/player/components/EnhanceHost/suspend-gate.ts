/**
 * Combines the reasons to keep the enhancement filters off.
 *
 * @module domains/player/components/EnhanceHost/suspend-gate
 * @remarks
 * Remote Playback and casting both put the picture on another screen; the
 * filters stay suspended while either is active.
 */

/** Setters of each reason; the pipeline is told the combined state. */
export interface SuspendGate {
  setRemote(isRemote: boolean): void
  setCasting(isCasting: boolean): void
}

/** Creates a gate that calls `apply(isSuspended)` on every change. */
export const createSuspendGate = (
  apply: (isSuspended: boolean) => void
): SuspendGate => {
  let isRemote = false
  let isCasting = false
  return {
    setRemote(value) {
      isRemote = value
      apply(isRemote || isCasting)
    },
    setCasting(value) {
      isCasting = value
      apply(isRemote || isCasting)
    },
  }
}
