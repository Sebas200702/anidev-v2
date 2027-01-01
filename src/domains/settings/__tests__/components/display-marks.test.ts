// @vitest-environment happy-dom
/**
 * The boot script of the look and language choices, run as the browser runs it.
 *
 * @module domains/settings/__tests__/components/display-marks
 */
import { readFileSync } from 'node:fs'
import { beforeEach, expect, it } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

const OPEN = '<script is:inline define:vars={{ names }}>'
const source = readFileSync(
  'src/domains/settings/components/settings-boot/display-marks.astro',
  'utf8'
)
const body = source.slice(
  source.indexOf(OPEN) + OPEN.length,
  source.lastIndexOf('</script>')
)
const names = {
  languages: ['es-419', 'es', 'en', 'ja', 'pt-BR', 'fr', 'de', 'it'],
  fallbacks: ['en', 'es', 'ja', 'ask'],
  playerKey: 'anidev:player:prefs',
}
type Apply = (
  site: Record<string, unknown>,
  player?: Record<string, unknown>
) => void
const apply: Apply = (site, player = {}) => {
  new Function('names', body)(names)
  ;(window as unknown as { applyDisplayMarks: Apply }).applyDisplayMarks(
    site,
    player
  )
}
const root = document.documentElement
const ATTRIBUTES = [
  'data-high-contrast',
  'data-reduced-motion',
  'data-motion',
  'data-spacing',
  'data-art-off',
  'data-tint',
  'data-anime-title',
  'data-title-lang',
]

beforeEach(() => {
  installMemoryStorage()
  for (const name of ATTRIBUTES) root.removeAttribute(name)
  root.style.fontSize = ''
})

it('marks nothing for a browser with no choices', () => {
  apply({})
  for (const name of ATTRIBUTES.filter((item) => item !== 'data-title-lang')) {
    expect(root.hasAttribute(name)).toBe(false)
  }
  expect(root.style.fontSize).toBe('')
})

it('sizes the text between 85 % and 130 %', () => {
  apply({ display: { textSize: 115 } })
  expect(root.style.fontSize).toBe('115%')
  apply({ display: { textSize: 400 } })
  expect(root.style.fontSize).toBe('')
})

it('spaces things closer or wider, and leaves normal alone', () => {
  apply({ display: { spacing: 'compact' } })
  expect(root.dataset.spacing).toBe('compact')
  apply({ display: { spacing: 'roomy' } })
  expect(root.dataset.spacing).toBe('roomy')
  apply({ display: { spacing: 'normal' } })
  expect(root.hasAttribute('data-spacing')).toBe(false)
})

it('reduces or forces animations, and follows the system by default', () => {
  apply({ display: { animations: 'reduced' } })
  expect(root.hasAttribute('data-reduced-motion')).toBe(true)
  apply({ display: { animations: 'all' } })
  expect(root.hasAttribute('data-reduced-motion')).toBe(false)
  expect(root.dataset.motion).toBe('all')
  apply({ display: { animations: 'system' } })
  expect(root.hasAttribute('data-motion')).toBe(false)
})

it('still honours the old switch to reduce motion', () => {
  apply({ display: { reducedMotion: true } })
  expect(root.hasAttribute('data-reduced-motion')).toBe(true)
  apply({ display: { reducedMotion: true, animations: 'all' } })
  expect(root.hasAttribute('data-reduced-motion')).toBe(false)
})

it('hides the artwork, tints pages and swaps the anime title on request', () => {
  apply({ display: { artwork: false, tint: true, animeTitle: 'text' } })
  expect(root.hasAttribute('data-art-off')).toBe(true)
  expect(root.hasAttribute('data-tint')).toBe(true)
  expect(root.dataset.animeTitle).toBe('text')
  apply({ display: { artwork: true, tint: false, animeTitle: 'logo' } })
  expect(root.hasAttribute('data-art-off')).toBe(false)
  expect(root.hasAttribute('data-tint')).toBe(false)
  expect(root.hasAttribute('data-anime-title')).toBe(false)
})

it('turns on high contrast', () => {
  apply({ display: { highContrast: true } })
  expect(root.hasAttribute('data-high-contrast')).toBe(true)
})

const titles = (site: Record<string, unknown>, language?: unknown) => {
  apply(site, language ? { language } : {})
  return root.dataset.titleLang ?? ''
}

it('shows titles in the language chosen for them', () => {
  expect(titles({ language: { titles: 'en' } })).toBe('en')
  expect(titles({ language: { titles: 'ja' } })).toBe('ja')
  expect(titles({ language: { titles: 'romaji' } })).toBe('')
})

it('follows the preferred language when it has titles', () => {
  expect(titles({}, { preferred: 'ja' })).toBe('ja')
  expect(titles({}, { preferred: 'en' })).toBe('en')
})

it('falls back to the second language when the preferred one has none', () => {
  expect(titles({}, { preferred: 'es-419', fallback: 'ja' })).toBe('ja')
  expect(titles({})).toBe('en')
})

it('uses Romaji when neither language has titles', () => {
  expect(titles({}, { preferred: 'fr', fallback: 'es' })).toBe('')
  expect(titles({}, { preferred: 'fr', fallback: 'ask' })).toBe('')
})

it('forgets a stored language the page no longer offers', () => {
  const stored = {
    language: { preferred: 'auto', fallback: 'ar', audio: 'dub' },
  }
  localStorage.setItem(names.playerKey, JSON.stringify(stored))
  apply({}, stored)
  expect(JSON.parse(localStorage.getItem(names.playerKey) ?? '{}')).toEqual({
    language: { audio: 'dub' },
  })
  expect(root.dataset.titleLang).toBe('en')
})

it('tells the server the list size and title language in a cookie', () => {
  apply({ lists: { size: '48' }, language: { titles: 'en' } })
  expect(document.cookie).toContain('anidev-view=48.en')
  apply({ lists: { size: '24' }, language: { titles: 'romaji' } })
  expect(document.cookie).not.toContain('48.en')
})
