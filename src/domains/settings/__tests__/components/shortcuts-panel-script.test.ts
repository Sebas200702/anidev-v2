// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

vi.mock('@config/env')
const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)
vi.mock('@components/confirm', () => m)

import { dismissChangeToasts } from '@settings/utils/change-toast'
import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { initShortcutsPanel } from '@settings/components/shortcuts-panel/script'

let dispose: (() => void) | undefined
let storage: Storage
const button = (action: string) =>
  document.querySelector(`[data-shortcut=${action}]`) as HTMLElement
const press = (init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.dispatchEvent(event)
  return event
}
const stored = () =>
  JSON.parse(storage.getItem('anidev:player:prefs') ?? '{}').controls?.keys

beforeEach(() => {
  dismissChangeToasts()
  vi.clearAllMocks()
  storage = installMemoryStorage()
  document.body.innerHTML = `<div data-shortcuts-panel>
    <button data-shortcut="mute"></button>
    <button data-shortcut="fullscreen"></button></div>`
  dispose = initShortcutsPanel()
})
afterEach(() => dispose?.())

describe('initShortcutsPanel', () => {
  it('does nothing on another page', () => {
    dispose?.()
    document.body.innerHTML = ''
    dispose = initShortcutsPanel()
    expect(dispose).toBeUndefined()
  })

  it('shows the current keys', () => {
    expect(button('mute').textContent).toBe('M')
    expect(button('fullscreen').textContent).toBe('F')
  })

  it('listens for a key after a click', () => {
    button('mute').click()
    expect(button('mute').textContent).toBe('Press a key')
    expect(button('mute').dataset.listening).toBe('')
  })

  it('stops listening when the click is elsewhere', () => {
    button('mute').click()
    document.body.click()
    expect(button('mute').textContent).toBe('M')
    expect(button('mute').dataset.listening).toBeUndefined()
  })

  it('ignores keys when nothing listens', () => {
    const event = press({ key: 'x' })
    expect(event.defaultPrevented).toBe(false)
    expect(stored()).toBeUndefined()
  })

  it('stores the chosen key and says so', () => {
    button('mute').click()
    const event = press({ key: 'x' })
    expect(event.defaultPrevented).toBe(true)
    expect(stored()).toMatchObject({ mute: 'x' })
    expect(button('mute').textContent).toBe('X')
    expect(lastToast(m)).toMatchObject({
      title: 'Saved',
      action: { label: 'Undo' },
    })
  })

  it('puts the keys back with Undo', async () => {
    button('mute').click()
    press({ key: 'x' })
    await lastToast(m).action?.run()
    expect(stored()).toBeUndefined()
    expect(button('mute').textContent).toBe('M')
  })

  it('swaps keys with the action that owned it', () => {
    button('mute').click()
    press({ key: 'f' })
    expect(stored()).toMatchObject({ mute: 'f', fullscreen: 'm' })
    expect(button('fullscreen').textContent).toBe('M')
  })

  it('cancels with Escape', () => {
    button('mute').click()
    press({ key: 'Escape' })
    expect(button('mute').textContent).toBe('M')
    expect(m.toast).not.toHaveBeenCalled()
  })

  it('lets Tab move the focus and cancels', () => {
    button('mute').click()
    const event = press({ key: 'Tab' })
    expect(event.defaultPrevented).toBe(false)
    expect(button('mute').textContent).toBe('M')
  })

  it.each([['1'], ['ArrowUp'], ['Shift'], ['Enter']])(
    'keeps waiting after the reserved key %s',
    (key) => {
      button('mute').click()
      press({ key })
      expect(button('mute').textContent).toBe('Press a key')
      expect(stored()).toBeUndefined()
    }
  )

  it('keeps waiting after a shortcut with Ctrl or Meta', () => {
    button('mute').click()
    press({ key: 'c', ctrlKey: true })
    press({ key: 'c', metaKey: true })
    expect(button('mute').textContent).toBe('Press a key')
  })

  it('redraws when the storage changes elsewhere', () => {
    button('mute').click()
    window.dispatchEvent(new Event('storage'))
    expect(button('mute').textContent).toBe('M')
  })
})

describe('Undo after later changes', () => {
  const change = (action: string, key: string) => {
    button(action).click()
    press({ key })
    return lastToast(m).action
  }

  it('leaves the shortcuts it did not touch', async () => {
    const first = change('mute', 'x')
    change('fullscreen', 'y')
    await first?.run()
    expect(stored()).toEqual({ fullscreen: 'y' })
  })

  it('leaves a shortcut changed again, restoring the rest of a swap', async () => {
    const swap = change('mute', 'f')
    change('fullscreen', 'y')
    await swap?.run()
    expect(stored()).toEqual({ fullscreen: 'y' })
    expect(button('mute').textContent).toBe('M')
  })

  it('does not duplicate a key given away since', async () => {
    const first = change('mute', 'x')
    change('fullscreen', 'm')
    await first?.run()
    expect(stored()).toEqual({ mute: 'x', fullscreen: 'm' })
    expect(lastToast(m)).toMatchObject({
      kind: 'error',
      title: 'Could not undo that',
    })
  })
})
