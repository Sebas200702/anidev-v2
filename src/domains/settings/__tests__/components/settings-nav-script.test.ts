// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { initSettingsNav } from '@settings/components/settings-nav/script'

let dispose: (() => void) | undefined
const search = () =>
  document.querySelector('[data-settings-search]') as HTMLInputElement
const type = (value: string) => {
  search().value = value
  search().dispatchEvent(new Event('input', { bubbles: true }))
}
const category = (name: string) =>
  document.querySelector(`[data-settings-category=${name}]`) as HTMLElement
const link = (name: string) =>
  document.querySelector(`[data-name=${name}]`) as HTMLElement

beforeEach(() => {
  document.body.innerHTML = `<nav data-settings-nav>
    <input data-settings-search />
    <section data-settings-category="open"><details>
      <a data-name="theme" data-terms="theme dark colour">Theme</a>
      <a data-name="data" data-terms="data export">Data</a>
    </details></section>
    <section data-settings-category="closed"><details>
      <a data-name="player" data-terms="player video">Player</a>
    </details></section>
    <p data-settings-none hidden>None</p>
  </nav>`
})
afterEach(() => {
  dispose?.()
  dispose = undefined
})

describe('initSettingsNav', () => {
  it('does nothing without the navigation', () => {
    document.body.innerHTML = ''
    expect(initSettingsNav()).toBeUndefined()
  })

  it('shows only links that match and opens their categories', () => {
    dispose = initSettingsNav()
    type(' Video ')
    expect(link('player').hidden).toBe(false)
    expect(link('theme').hidden).toBe(true)
    expect(category('open').hidden).toBe(true)
    expect(category('closed').hidden).toBe(false)
    expect(category('closed').querySelector('details')?.open).toBe(true)
    expect(
      document.querySelector('[data-settings-none]')?.hasAttribute('hidden')
    ).toBe(true)
  })

  it('shows the empty message when nothing matches', () => {
    dispose = initSettingsNav()
    type('zzz')
    expect(category('open').hidden).toBe(true)
    expect(category('closed').hidden).toBe(true)
    expect(
      document.querySelector('[data-settings-none]')?.hasAttribute('hidden')
    ).toBe(false)
  })

  it('restores the default open state for an empty search', () => {
    dispose = initSettingsNav()
    type('video')
    type('')
    expect(category('open').hidden).toBe(false)
    expect(category('open').querySelector('details')?.open).toBe(true)
    expect(category('closed').querySelector('details')?.open).toBe(false)
  })

  it('stops filtering after dispose', () => {
    dispose = initSettingsNav()
    dispose?.()
    type('video')
    expect(link('theme').hidden).toBe(false)
  })
})
