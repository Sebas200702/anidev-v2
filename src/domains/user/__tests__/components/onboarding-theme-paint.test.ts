// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

import {
  paintControls,
  paintPage,
} from '@user/components/onboarding-theme/paint'
import { type Appearance, MAX_CUSTOM_THEMES } from '@utils/theme'

const custom = (id: string, accent = '#123456') => ({
  id,
  name: `Theme ${id}`,
  hue: 10,
  intensity: 50,
  accent,
})
const look = (over: Partial<Appearance> = {}): Appearance => ({
  mode: 'dark',
  themeId: 'anidev',
  customThemes: [],
  ...over,
})
const html = `<form>
  <div data-theme-list>
    <button data-theme-create type="button">New</button>
  </div>
  <template data-theme-template><label>
    <input type="radio" name="theme" />
    <span data-theme-swatch></span><span data-theme-name></span>
  </label></template>
  <input type="radio" name="accent" value="#4a89ff" />
  <input type="radio" name="accent" value="#ff7eb6" />
  <input type="radio" name="mode" value="dark" />
  <input type="radio" name="mode" value="light" />
  <span data-other-accent></span>
  <input data-accent-color />
  <button data-theme-edit type="button">Edit</button>
</form>`
const form = () => document.querySelector('form') as HTMLFormElement
const options = () => [
  ...form().querySelectorAll<HTMLElement>('[data-theme-option]'),
]
const q = (selector: string) => form().querySelector(selector) as HTMLElement

beforeEach(() => {
  document.head.innerHTML = ''
  document.body.innerHTML = html
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.daytime
})

describe('paintPage', () => {
  it('creates the theme style once and updates it', () => {
    paintPage({ hue: 350, intensity: 70, accent: '#ff7eb6' }, 'dark')
    const first = document.getElementById('user-theme')
    expect(first?.textContent).not.toBe('')
    paintPage({ hue: 100, intensity: 10, accent: '#ff7eb6' }, 'light')
    expect(document.querySelectorAll('#user-theme')).toHaveLength(1)
    expect(document.getElementById('user-theme')).toBe(first)
  })
})

describe('paintControls', () => {
  it('builds an option per preset and one per custom theme before create', () => {
    paintControls(form(), look({ customThemes: [custom('mine')] }))
    const ids = options().map((option) => option.dataset.themeOption)
    expect(ids).toEqual([
      'anidev',
      'sakura',
      'midnight',
      'matcha',
      'ember',
      'ink',
      'mine',
    ])
    const list = q('[data-theme-list]')
    expect(list.lastElementChild).toBe(q('[data-theme-create]'))
    expect(options()[6]?.querySelector('[data-theme-name]')?.textContent).toBe(
      'Theme mine'
    )
  })

  it('checks the chosen theme and paints each swatch', () => {
    paintControls(form(), look({ themeId: 'sakura' }))
    const checked = options().filter(
      (option) => option.querySelector('input')?.checked
    )
    expect(checked.map((option) => option.dataset.themeOption)).toEqual([
      'sakura',
    ])
    expect(
      options()[0]?.querySelector<HTMLElement>('[data-theme-swatch]')?.style
        .background
    ).toContain('linear-gradient')
  })

  it('paints a solid swatch with the accent alone', () => {
    const template = q('[data-theme-template]') as HTMLTemplateElement
    const swatch = template.content.querySelector('[data-theme-swatch]')
    swatch?.setAttribute('data-solid', '')
    paintControls(form(), look())
    const background = options()[0]?.querySelector<HTMLElement>(
      '[data-theme-swatch]'
    )?.style.background
    expect(background).not.toContain('linear-gradient')
    expect(background).toBeTruthy()
  })

  it('reuses existing options and drops the ones that no longer exist', () => {
    paintControls(form(), look({ customThemes: [custom('mine')] }))
    const kept = options()[0]
    paintControls(form(), look())
    expect(options()).toHaveLength(6)
    expect(options()[0]).toBe(kept)
  })

  it('marks the accent and the mode', () => {
    paintControls(form(), look({ mode: 'light', accent: '#ff7eb6' }))
    const checked = (name: string) =>
      [...form().querySelectorAll<HTMLInputElement>(`[name=${name}]`)].find(
        (input) => input.checked
      )?.value
    expect(checked('accent')).toBe('#ff7eb6')
    expect(checked('mode')).toBe('light')
    expect(q('[data-other-accent]').hasAttribute('data-chosen')).toBe(false)
    expect((q('[data-accent-color]') as HTMLInputElement).value).toBe('#ff7eb6')
  })

  it('flags an accent that is not in the palette', () => {
    paintControls(form(), look({ accent: '#010203' }))
    expect(q('[data-other-accent]').hasAttribute('data-chosen')).toBe(true)
  })

  it('offers editing only for a custom theme', () => {
    paintControls(form(), look())
    expect(q('[data-theme-edit]').hasAttribute('hidden')).toBe(true)
    paintControls(
      form(),
      look({ themeId: 'mine', customThemes: [custom('mine')] })
    )
    expect(q('[data-theme-edit]').hasAttribute('hidden')).toBe(false)
  })

  it('hides create at the limit of custom themes', () => {
    const many = Array.from({ length: MAX_CUSTOM_THEMES }, (_, i) =>
      custom(`c${i}`)
    )
    paintControls(form(), look({ customThemes: many }))
    expect(q('[data-theme-create]').hasAttribute('hidden')).toBe(true)
    paintControls(form(), look())
    expect(q('[data-theme-create]').hasAttribute('hidden')).toBe(false)
  })

  it.each([
    ['system', true, 'light'],
    ['system', false, 'dark'],
  ])('resolves the %s scheme (light media %s)', (mode, isLight) => {
    vi.stubGlobal('matchMedia', () => ({ matches: isLight }))
    expect(() =>
      paintControls(form(), look({ mode: mode as Appearance['mode'] }))
    ).not.toThrow()
    expect(
      options()[0]?.querySelector<HTMLElement>('[data-theme-swatch]')?.style
        .background
    ).toBeTruthy()
  })

  it.each(['day', 'night'])('follows the hour of the %s', (daytime) => {
    document.documentElement.dataset.daytime = daytime
    paintControls(form(), look({ mode: 'hour' }))
    expect(options()).toHaveLength(6)
  })

  it('does nothing without the list or the template', () => {
    document.body.innerHTML = '<form><input name="mode" value="dark" /></form>'
    expect(() => paintControls(form(), look())).not.toThrow()
  })
})
