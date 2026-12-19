/**
 * Builders of the playground controls the player showcase entries declare.
 *
 * @module domains/player/showcase/controls
 */
import type { ShowcaseControl } from '@components/showcase'

export {
  booleanControl,
  numberControl,
  textControl,
} from '@components/showcase/controls'

/** A control edited as JSON. */
export const jsonControl = (name: string, label: string): ShowcaseControl => ({
  name,
  label,
  kind: 'json',
})

/** A control picking one of `options`. */
export const selectControl = (
  name: string,
  label: string,
  options: readonly string[]
): ShowcaseControl => ({ name, label, kind: 'select', options })

/** Playback status shared by the bar and stage entries. */
export const statusControl = selectControl('status', 'Status', [
  'playing',
  'paused',
  'loading',
  'error',
])
