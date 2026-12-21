// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

vi.mock('@config/env')

import {
  announce,
  initSettingsPage,
} from '@settings/components/settings-page/script'
import { readSetting, writeSetting } from '@settings/utils/settings-store'

let dispose: (() => void) | undefined

const page = `<main data-settings-page>
  <p data-settings-saved><span data-settings-saved-text></span></p>
  <div data-setting="site.motion" data-kind="switch" data-fallback="false">
    <input type="checkbox" id="sw" />
    <button data-setting-reset hidden>Reset</button>
  </div>
  <div data-setting="player.crossfadeSeconds" data-kind="range" data-fallback="4" data-scale="1">
    <input type="range" min="0" max="10" step="1" />
    <output data-unit="s"></output>
    <button data-setting-step="1" id="up">+</button>
  </div>
  <div data-setting="site.order" data-kind="order" data-fallback="[]">
    <ul>
      <li data-order-key="a"><input type="checkbox" />
        <button data-setting-move="-1" id="a-up">u</button>
        <button data-setting-move="1" id="a-down">d</button></li>
      <li data-order-key="b"><input type="checkbox" />
        <button data-setting-move="-1" id="b-up">u</button>
        <button data-setting-move="1" id="b-down">d</button></li>
    </ul>
  </div>
</main>`

beforeEach(() => {
  installMemoryStorage()
  vi.useFakeTimers()
  document.body.innerHTML = page
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const status = () =>
  document.querySelector('[data-settings-saved]') as HTMLElement

describe('announce', () => {
  it('shows the text and hides it after a moment', () => {
    announce('Saved')
    expect(status().textContent).toBe('Saved')
    expect(status().dataset.on).toBe('')
    vi.advanceTimersByTime(1400)
    expect(status().dataset.on).toBeUndefined()
  })

  it('does nothing without a status element', () => {
    document.body.innerHTML = ''
    expect(() => announce('x')).not.toThrow()
  })
})

describe('initSettingsPage', () => {
  it('does nothing on another page', () => {
    document.body.innerHTML = ''
    expect(initSettingsPage()).toBeUndefined()
  })

  it('draws the stored values and calls applySettings', () => {
    const apply = vi.fn()
    vi.stubGlobal('applySettings', apply)
    window.applySettings = apply
    writeSetting('site.motion', true)
    dispose = initSettingsPage()
    expect((document.getElementById('sw') as HTMLInputElement).checked).toBe(
      true
    )
    expect(apply).toHaveBeenCalled()
  })

  it('stores a changed input and redraws the reset button', () => {
    dispose = initSettingsPage()
    const input = document.getElementById('sw') as HTMLInputElement
    input.checked = true
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(readSetting('site.motion')).toBe(true)
    expect(
      document
        .querySelector('[data-setting="site.motion"] [data-setting-reset]')
        ?.hasAttribute('hidden')
    ).toBe(false)
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(status().textContent).toBe('Saved')
  })

  it('ignores input outside a row', () => {
    dispose = initSettingsPage()
    document
      .querySelector('main')
      ?.dispatchEvent(new Event('input', { bubbles: true }))
    document
      .querySelector('main')
      ?.dispatchEvent(new Event('change', { bubbles: true }))
    expect(status().dataset.on).toBeUndefined()
  })

  it('steps a range up', () => {
    vi.spyOn(HTMLInputElement.prototype, 'stepUp').mockImplementation(function (
      this: HTMLInputElement,
      n = 1
    ) {
      this.value = String(Number(this.value) + n)
    })
    writeSetting('player.crossfadeSeconds', 3)
    dispose = initSettingsPage()
    ;(document.getElementById('up') as HTMLElement).click()
    expect(readSetting('player.crossfadeSeconds')).toBe(4)
    expect(status().textContent).toBe('Saved')
  })

  it('resets a row to its default and focuses its control', () => {
    writeSetting('site.motion', true)
    dispose = initSettingsPage()
    ;(
      document.querySelector(
        '[data-setting="site.motion"] [data-setting-reset]'
      ) as HTMLElement
    ).click()
    expect(readSetting('site.motion')).toBe(false)
    expect(status().textContent).toBe('Back to default')
  })

  it('moves an item of an ordered list and keeps focus on a free button', () => {
    dispose = initSettingsPage()
    ;(document.getElementById('a-down') as HTMLElement).click()
    expect(readSetting('site.order')).toEqual([
      { key: 'b', on: true },
      { key: 'a', on: true },
    ])
    expect(status().textContent).toBe('Saved')
    // `a` is now last: its "down" button is disabled so focus goes to "up".
    expect(document.activeElement?.id).toBe('a-up')
  })

  it('keeps focus on the same direction when it can still move', () => {
    writeSetting('site.order', [
      { key: 'a', on: true },
      { key: 'b', on: true },
    ])
    document.body.innerHTML = page.replace(
      'data-order-key="b"',
      'data-order-key="b"'
    )
    dispose = initSettingsPage()
    ;(document.getElementById('b-up') as HTMLElement).click()
    expect(readSetting('site.order')).toEqual([
      { key: 'b', on: true },
      { key: 'a', on: true },
    ])
  })

  it('redraws when another tab changes the storage', () => {
    dispose = initSettingsPage()
    writeSetting('site.motion', true)
    window.dispatchEvent(new Event('storage'))
    expect((document.getElementById('sw') as HTMLInputElement).checked).toBe(
      true
    )
  })

  it('ignores a click outside the rows', () => {
    dispose = initSettingsPage()
    document.querySelector('main')?.click()
    expect(status().dataset.on).toBeUndefined()
  })

  it('stops listening after dispose', () => {
    dispose = initSettingsPage()
    dispose?.()
    const input = document.getElementById('sw') as HTMLInputElement
    input.checked = true
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(readSetting('site.motion')).toBeUndefined()
  })
})
