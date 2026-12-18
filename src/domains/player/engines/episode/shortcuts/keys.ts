/**
 * Actions of the keys the viewer can change.
 *
 * @module domains/player/engines/episode/shortcuts/keys
 */
import { DEFAULT_KEYS } from '@player/default-extras'
import type { ControlsPrefs, KeyAction } from '@player/types'
import type { ShortcutAction } from './util'

const toAction = (
  id: Exclude<KeyAction, 'search'>,
  jumpSeconds: number
): ShortcutAction => {
  switch (id) {
    case 'back':
      return { type: 'seek-by', seconds: -jumpSeconds }
    case 'forward':
      return { type: 'seek-by', seconds: jumpSeconds }
    case 'slower':
      return { type: 'rate-by', direction: -1 }
    case 'faster':
      return { type: 'rate-by', direction: 1 }
    default:
      return { type: id }
  }
}

/** Action of a key: the ones of the viewer over the usual ones. */
export const findByKey = (
  key: string,
  { keys, jumpSeconds }: ControlsPrefs
): ShortcutAction | undefined => {
  const chosen = { ...DEFAULT_KEYS, ...keys }
  const id = (Object.keys(chosen) as KeyAction[]).find(
    (action) => chosen[action] === key
  )
  // The quick search owns its key: the player must not act on it.
  return id && id !== 'search' ? toAction(id, jumpSeconds) : undefined
}

/**
 * @returns The action for the event, or `undefined` when it is not ours
 * (modifier chords, inputs, outside the player, a control owns the key)
 */
