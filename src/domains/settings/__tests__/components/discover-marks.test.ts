// @vitest-environment happy-dom
/**
 * The boot script of the Discover choices, run as the browser runs it.
 *
 * @module domains/settings/__tests__/components/discover-marks
 */
import { readFileSync } from 'node:fs'
import { HOME_SECTION_KEYS } from '@utils/home-sections'
import { beforeEach, expect, it } from 'vitest'

const source = readFileSync(
  'src/domains/settings/components/settings-boot/discover-marks.astro',
  'utf8'
)
const body = source.slice(
  source.indexOf('<script is:inline define:vars={{ names }}>') +
    '<script is:inline define:vars={{ names }}>'.length,
  source.lastIndexOf('</script>')
)
const names = { homeKeys: HOME_SECTION_KEYS, style: 'home-prefs' }
type Apply = (site: Record<string, unknown>) => void
const apply = (site: Record<string, unknown>) => {
  new Function('names', body)(names)
  ;(window as unknown as { applyDiscoverMarks: Apply }).applyDiscoverMarks(site)
}
/** What the control stores: every section in the default order. */
const shown = (off: Record<string, boolean> = {}) =>
  HOME_SECTION_KEYS.map((key) => ({ key, on: off[key] ?? true }))
const css = () => document.getElementById('home-prefs')?.textContent

beforeEach(() => {
  document.documentElement.removeAttribute('data-spoilers')
  document.documentElement.removeAttribute('data-hide-format')
  document.getElementById('home-prefs')?.remove()
})

it('marks nothing and writes no style for a browser with no choices', () => {
  apply({})
  expect(document.documentElement.hasAttribute('data-spoilers')).toBe(false)
  expect(document.documentElement.hasAttribute('data-hide-format')).toBe(false)
  expect(css()).toBeUndefined()
})

it('lists the episode parts and the cast to cover, only known parts', () => {
  apply({ spoilers: { episodes: ['thumb', 'bogus', 'synopsis'], cast: true } })
  expect(document.documentElement.dataset.spoilers).toBe('thumb synopsis cast')
})

it('lists the hidden formats as plain tokens only', () => {
  apply({ hidden: { formats: ['Movie', 'ONA', 'a"]{}', 3] } })
  expect(document.documentElement.dataset.hideFormat).toBe('Movie ONA')
})

it('hides a section without fixing the order of the others', () => {
  apply({ home: { sections: shown({ banner: false }) } })
  expect(css()).toBe('[data-home-section="banner"]{display:none}')
})

it('numbers every section once the order is changed, hidden ones too', () => {
  const sections = [...HOME_SECTION_KEYS].reverse().map((key) => ({
    key,
    on: key !== 'dossier',
  }))
  apply({ home: { sections } })
  expect(css()).toContain('[data-home-section="search-cta"]{order:0;}')
  expect(css()).toContain('[data-home-section="dossier"]{order:5;display:none}')
  expect(css()).toContain('[data-home-section="spotlight"]{order:8;}')
})

it('drops the style again when the choices go back to the default', () => {
  apply({ home: { sections: shown({ banner: false }) } })
  apply({})
  expect(css()).toBeUndefined()
})
