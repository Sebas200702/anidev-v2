/**
 * Combines the reasons to keep the enhancement filters off.
 *
 * @module domains/player/components/EnhanceHost/suspend-gate
 * @remarks
 * Remote Playback and casting both put the picture on another screen, and
 * Document Picture-in-Picture moves the video out of the page (the canvas
 * would stay behind), and so does a device on battery when the viewer chose
 * to pause the enhancement there; the filters stay suspended while any is active.
 */

/** Setters of each reason; the pipeline is told the combined state. */
export interface SuspendGate {
  setRemote(isRemote: boolean): void
  setCasting(isCasting: boolean): void
  setPip(isPip: boolean): void
  setBattery(isOnBattery: boolean): void
}

/** Creates a gate that calls `apply(isSuspended)` on every change. */
export const createSuspendGate = (
  apply: (isSuspended: boolean) => void
): SuspendGate => {
  let isRemote = false
  let isCasting = false
  let isPip = false
  let isOnBattery = false
  const suspended = () => isRemote || isCasting || isPip || isOnBattery
  return {
    setRemote(value) {
      isRemote = value
      apply(suspended())
    },
    setCasting(value) {
      isCasting = value
      apply(suspended())
    },
    setPip(value) {
      isPip = value
      apply(suspended())
    },
    setBattery(value) {
      isOnBattery = value
      apply(suspended())
    },
  }
}
