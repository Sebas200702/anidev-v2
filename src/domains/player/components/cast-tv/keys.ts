/**
 * Remote keys of the Cast receiver.
 *
 * @module domains/player/components/cast-tv/keys
 * @remarks
 * The Cast SDK also plays, pauses and seeks with these keys. Both handling one
 * press toggles twice or jumps twice as far, so they stop here.
 */
import { TOGGLE_KEYS } from '@player/cast/tv-screen'

const OWN_KEYS = [...TOGGLE_KEYS, 'ArrowLeft', 'ArrowRight']

/** Reports every key press; must be bound before the SDK starts. */
export function bindTvKeys(
  target: EventTarget,
  onKey: (key: string, repeat: boolean) => void
) {
  const handle = (event: Event) => {
    const { key, repeat } = event as KeyboardEvent
    if (OWN_KEYS.includes(key)) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
    if (event.type === 'keydown') onKey(key, repeat)
  }
  target.addEventListener('keydown', handle, true)
  target.addEventListener('keyup', handle, true)
}
