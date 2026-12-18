/**
 * The pages of "You", "Appearance" and "Language" as the mockup shows them.
 *
 * @module domains/settings/__tests__/catalog/mockup-pages
 */
import { findSettingsPage } from '@settings/catalog'
import type { Setting } from '@settings/catalog'
import { describe, expect, it } from 'vitest'

const rowsOf = (slug: string): Setting[] =>
  findSettingsPage(slug)?.page.blocks.flatMap(({ settings }) => settings) ?? []
const row = (slug: string, label: string) => {
  const found = rowsOf(slug).find((item) => item.label === label)
  if (!found) throw new Error(`${slug} has no row ${label}`)
  return found
}
const labels = (setting: Setting) =>
  'options' in setting.control
    ? setting.control.options.map(({ label }) => label)
    : []
const values = (setting: Setting) =>
  'options' in setting.control
    ? setting.control.options.map(({ value }) => value)
    : []

describe('Profile', () => {
  const page = findSettingsPage('profile')?.page
  it('is open for a visitor', () => expect(page?.needsAccount).toBeFalsy())
  it('says what it is', () =>
    expect(page?.description).toBe('Your picture, banner and who you are.'))
})

describe('Lists and progress', () => {
  const page = findSettingsPage('lists')?.page
  it('is open for a visitor', () => expect(page?.needsAccount).toBeFalsy())
  it('says what it is', () =>
    expect(page?.description).toBe('How AniDev keeps count for you.'))
  it('lists the rows in order', () =>
    expect(rowsOf('lists').map(({ label }) => label)).toEqual([
      'New titles go to',
      'Move them as I watch or read',
      'An episode counts from',
      'New playlists are',
    ]))
  it('sends new titles to Plan to watch, Watching or Ask me', () => {
    const setting = row('lists', 'New titles go to')
    expect(labels(setting)).toEqual(['Plan to watch', 'Watching', 'Ask me'])
    expect(setting.fallback).toBe('plan_to_watch')
    expect(setting.account).toBe(true)
    expect(setting.hint).toBeUndefined()
  })
  it('moves titles by default, only with an account', () => {
    const setting = row('lists', 'Move them as I watch or read')
    expect(setting.fallback).toBe(true)
    expect(setting.account).toBe(true)
    expect(setting.hint).toBe(
      'To Watching when you start, to Completed when you finish.'
    )
  })
  it('counts an episode from 70 to 100 in steps of 5, for everybody', () => {
    const setting = row('lists', 'An episode counts from')
    expect(setting.control).toMatchObject({
      kind: 'range',
      min: 70,
      max: 100,
      step: 5,
    })
    expect(setting.fallback).toBe(0.9)
    expect(setting.account).toBeFalsy()
  })
  it('makes new playlists private, link or public', () => {
    const setting = row('lists', 'New playlists are')
    expect(labels(setting)).toEqual(['Private', 'With link', 'Public'])
    expect(values(setting)).toEqual(['private', 'unlisted', 'published'])
    expect(setting.fallback).toBe('private')
    expect(setting.account).toBe(true)
  })
})

describe('Theme', () => {
  const page = findSettingsPage('theme')?.page
  it('has the site preview and the theme panel', () => {
    expect(page?.preview).toBe('site')
    expect(page?.panel).toBe('theme')
  })
  it('tints each page with its artwork, off', () => {
    const setting = rowsOf('theme').find(
      ({ label }) => label === 'Tint each page with its artwork'
    )
    expect(setting?.fallback).toBe(false)
    expect(setting?.control.kind).toBe('switch')
  })
})

describe('Text and motion', () => {
  const page = findSettingsPage('text-and-motion')?.page
  it('has the site preview', () => expect(page?.preview).toBe('site'))
  it('lists the rows in order', () =>
    expect(rowsOf('text-and-motion').map(({ label }) => label)).toEqual([
      'Text size',
      'Space between things',
      'High contrast',
      'Animations',
      'Artwork behind pages',
      'Anime titles as',
    ]))
  it('spaces things compact, normal or roomy', () => {
    const setting = row('text-and-motion', 'Space between things')
    expect(labels(setting)).toEqual(['Compact', 'Normal', 'Roomy'])
    expect(setting.fallback).toBe('normal')
  })
  it('has no hint on high contrast', () =>
    expect(row('text-and-motion', 'High contrast').hint).toBeUndefined())
  it('follows the system for animations unless told otherwise', () => {
    const setting = row('text-and-motion', 'Animations')
    expect(labels(setting)).toEqual(['System', 'Reduced', 'All'])
    expect(setting.fallback).toBe('system')
  })
  it('shows the artwork behind pages by default', () =>
    expect(row('text-and-motion', 'Artwork behind pages').fallback).toBe(true))
  it('shows the logo of an anime unless text is chosen', () => {
    const setting = row('text-and-motion', 'Anime titles as')
    expect(labels(setting)).toEqual(['Logo', 'Text'])
    expect(setting.fallback).toBe('logo')
  })
})

describe('Language', () => {
  const page = findSettingsPage('language')?.page
  const languages = [
    'Español (Latinoamérica)',
    'Español (España)',
    'English',
    '日本語',
    'Português (Brasil)',
    'Français',
    'Deutsch',
    'Italiano',
  ]
  it('says what it is and has the episode preview', () => {
    expect(page?.description).toBe('Choose once for everything.')
    expect(page?.preview).toBe('language')
  })
  it('prefers Español (Latinoamérica), with a hint', () => {
    const setting = row('language', 'Preferred language')
    expect(labels(setting)).toEqual(languages)
    expect(setting.hint).toBe('Anime titles, episodes, manga and lyrics.')
    expect(setting.fallback).toBe('es-419')
  })
  it('falls back to English, another language or asks', () => {
    const setting = row('language', 'If it is not available')
    expect(labels(setting)).toEqual([
      'English',
      'Español (España)',
      '日本語',
      'Ask me',
    ])
    expect(setting.fallback).toBe('en')
  })
  it('has no hint on titles and starts on the preferred language', () => {
    const setting = row('language', 'Titles')
    expect(labels(setting)).toEqual([
      'Same as preferred',
      'Romaji',
      'English',
      '日本語',
    ])
    expect(setting.hint).toBeUndefined()
    expect(setting.fallback).toBe('preferred')
  })
  it.each(['Episodes', 'Manga', 'Lyrics'])(
    '%s can use another language',
    (label) => {
      const setting = row('language', label)
      expect(labels(setting)).toEqual(['Same as preferred', ...languages])
      expect(setting.fallback).toBe('preferred')
    }
  )
  it('puts the exceptions under their own heading', () => {
    const blocks = page?.blocks ?? []
    expect(blocks.map(({ title }) => title)).toEqual([
      undefined,
      'Another language only for',
    ])
    expect(blocks[1]?.settings.map(({ label }) => label)).toEqual([
      'Titles',
      'Episodes',
      'Manga',
      'Lyrics',
    ])
  })
})
