/**
 * Look of a shared control this person may not use.
 *
 * @module domains/player/components/ControlBar/locked
 * @remarks
 * The button still answers a press: the room explains who can and offers to
 * ask, so it is crossed out instead of disabled.
 */
export const LOCKED_CLASS =
  "relative text-neutral-500! after:pointer-events-none after:absolute after:inset-x-1.5 after:top-1/2 after:h-0.5 after:-rotate-45 after:bg-neutral-400 after:content-['']"

/** Accessible name of a control, saying when it is locked. */
export const lockedLabel = (label: string, isLocked = false): string =>
  isLocked ? `${label}, locked for you` : label
