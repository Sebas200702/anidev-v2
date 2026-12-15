/**
 * Whether Shift is held, read from the keyboard.
 *
 * @module domains/player/components/QueueAddPicker/shift-key
 * @remarks A click on a checkbox's `<label>` reaches the checkbox without
 * `shiftKey`, so the checklist reads the key state here to keep shift-click
 * ranges working on the whole row. Listeners install once, lazily.
 */
let isHeld = false
let isListening = false

const track = (event: KeyboardEvent) => {
  isHeld = event.shiftKey
}

const listen = () => {
  if (isListening || typeof window === 'undefined') return
  isListening = true
  window.addEventListener('keydown', track, true)
  window.addEventListener('keyup', track, true)
  window.addEventListener('blur', () => {
    isHeld = false
  })
}

/** Starts tracking Shift; call while the checklist is shown. */
export const trackShiftKey = (): void => listen()

/** Whether Shift is held right now. */
export const isShiftHeld = (): boolean => isHeld
