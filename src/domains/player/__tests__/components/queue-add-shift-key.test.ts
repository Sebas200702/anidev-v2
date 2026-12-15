// @vitest-environment happy-dom
/**
 * Unit tests for the Shift state the queue checklist reads on label clicks.
 *
 * @module domains/player/__tests__/components/queue-add-shift-key
 */
import {
  isShiftHeld,
  trackShiftKey,
} from '@player/components/QueueAddPicker/shift-key'
import { describe, expect, it } from 'vitest'

const press = (type: 'keydown' | 'keyup', shiftKey: boolean) =>
  window.dispatchEvent(new KeyboardEvent(type, { key: 'Shift', shiftKey }))

describe('shift key state', () => {
  it('is held between Shift down and Shift up', () => {
    trackShiftKey()
    press('keydown', true)
    expect(isShiftHeld()).toBe(true)
    press('keyup', false)
    expect(isShiftHeld()).toBe(false)
  })

  it('lets go when the window loses focus', () => {
    trackShiftKey()
    press('keydown', true)
    window.dispatchEvent(new Event('blur'))
    expect(isShiftHeld()).toBe(false)
  })
})
