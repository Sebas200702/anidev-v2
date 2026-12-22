/**
 * Builders of the playground controls the player showcase entries declare.
 *
 * @module domains/player/showcase/controls
 */
import type { ShowcaseControl } from '@components/showcase'

import { selectControl } from '@components/showcase/controls'

export {
  booleanControl,
  numberControl,
  selectControl,
  textControl,
} from '@components/showcase/controls'

/** A control edited as JSON. */
export const jsonControl = (name: string, label: string): ShowcaseControl => ({
  name,
  label,
  kind: 'json',
})

/** Playback status shared by the bar and stage entries. */
export const statusControl = selectControl('status', 'Status', [
  'playing',
  'paused',
  'loading',
  'error',
])
