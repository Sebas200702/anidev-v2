// @vitest-environment happy-dom
/**
 * The boot script of the site language, run as the browser runs it.
 *
 * @module domains/settings/__tests__/components/language-marks
 */
import { readFileSync } from 'node:fs'
import { LANGUAGE_MARKS_NAMES as names } from '@settings/components/settings-boot/boot-names'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const source = readFileSync(
  'src/domains/settings/components/settings-boot/language-marks.astro',
  'utf8'
)
const open = '<script is:inline define:vars={{ names }}>'
const body = source.slice(
  source.indexOf(open) + open.length,
  source.lastIndexOf('</script>')
)

const boot = (path: string, browser: string[], stored = {}) => {
  for (const [key, value] of Object.entries(stored)) {
    localStorage.setItem(key, JSON.stringify(value))
  }
  const url = new URL(path, 'https://anidev.test')
  const replace = vi.fn()
  vi.stubGlobal('location', {
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
    replace,
  })
  vi.stubGlobal('navigator', { languages: browser })
  new Function('names', body)(names)
  return replace
}
const interfaceIs = (tag: string) => ({
  [names.siteKey]: { language: { interface: tag } },
})
const prefers = (preferred: string, fallback?: string) => ({
  [names.playerKey]: { language: { preferred, fallback } },
})

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

it('follows the browser while nothing is chosen', () => {
  expect(boot('/anime/1?tab=x#top', ['es-CO', 'en'])).toHaveBeenCalledWith(
    '/es/anime/1?tab=x#top'
  )
})

it('takes the first browser language the site has', () => {
  expect(boot('/', ['ja-JP', 'en-US', 'es'])).not.toHaveBeenCalled()
  expect(boot('/', ['ja-JP', 'es-MX'])).toHaveBeenCalledWith('/es')
  expect(boot('/', ['fr-CA'])).toHaveBeenCalledWith('/fr')
})

it('leaves a Spanish link alone for an English browser', () => {
  expect(boot('/es/faq', ['en-US'])).not.toHaveBeenCalled()
})

it('lets the preferred language win over the browser and the link', () => {
  expect(boot('/faq', ['en-US'], prefers('es-419'))).toHaveBeenCalledWith(
    '/es/faq'
  )
  localStorage.clear()
  expect(boot('/es', ['es'], prefers('en'))).toHaveBeenCalledWith('/')
})

it('uses the second language when the site lacks the first', () => {
  expect(boot('/faq', ['en'], prefers('ja', 'es'))).toHaveBeenCalledWith(
    '/es/faq'
  )
})

it('lets the site language win over the preferred one', () => {
  const stored = { ...interfaceIs('en'), ...prefers('es-419') }
  expect(boot('/es/faq', ['es'], stored)).toHaveBeenCalledWith('/faq')
})

it('remembers the language picked on a link', () => {
  boot('/faq', ['en'])
  document.body.innerHTML = '<a href="#" hreflang="es-419">Español</a>'
  document.querySelector('a')?.click()
  const site = JSON.parse(localStorage.getItem(names.siteKey) ?? '{}')
  expect(site.language.interface).toBe('es-419')
})
