/**
 * Moves the cues of a `<track>` onto the playing cut.
 *
 * @module domains/player/engines/episode/subtitle-sync/move
 * @remarks
 * The times of the browser's own cues are changed in place, so the file URL
 * stays the signed one the CSP allows. A track reloaded by the browser has
 * new cue objects, which are moved in turn.
 */
import { shiftAt, type Alignment } from '@player/engines/episode/cue-align'

/** Cues already moved: never twice. */
const moved = new WeakSet<object>()

/**
 * @param element - The track; its cues may not have loaded yet
 * @param onMoved - Runs after cues changed
 */
export const moveCues = (
  element: HTMLTrackElement,
  alignment: Alignment,
  onMoved: () => void
): void => {
  const apply = () => {
    const cues = Array.from(element.track?.cues ?? []).filter(
      (cue) => !moved.has(cue)
    )
    for (const cue of cues) {
      const shift = shiftAt(alignment, cue.startTime)
      if (shift === null) continue
      moved.add(cue)
      const end = cue.endTime + shift
      cue.startTime = Math.max(0, cue.startTime + shift)
      cue.endTime = Math.max(0, end)
    }
    if (cues.length > 0) onMoved()
  }
  element.addEventListener('load', apply)
  apply()
}
