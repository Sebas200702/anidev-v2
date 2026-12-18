/**
 * The per-use languages of "Another language only for".
 *
 * @module domains/player/__tests__/services/language-setting
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const stored = vi.hoisted(() => ({ values: {} as Record<string, unknown> }))
vi.mock('@settings/utils/settings-store', () => ({
  readSetting: (path: string) => stored.values[path],
}))

import {
  lyricsLayerTags,
  mangaLanguageSetting,
} from '@player/services/language-setting'

describe('mangaLanguageSetting', () => {
  beforeEach(() => {
    stored.values = {}
  })

  it('is the preferred language when manga has none of its own', () => {
    expect(mangaLanguageSetting()).toBe('es-419')
    stored.values['player.language.preferred'] = 'en'
    stored.values['site.language.manga'] = 'preferred'
    expect(mangaLanguageSetting()).toBe('en')
  })

  it('is the language chosen only for manga', () => {
    stored.values['site.language.manga'] = 'pt-BR'
    expect(mangaLanguageSetting()).toBe('pt-BR')
  })

  it('is nothing for a value that is not a language', () => {
    stored.values['site.language.manga'] = 'x'
    stored.values['player.language.preferred'] = 'auto'
    expect(mangaLanguageSetting()).toBe('es-419')
  })
})

describe('lyricsLayerTags', () => {
  beforeEach(() => {
    stored.values = {}
  })

  it('shows the original and the base of the preferred language', () => {
    expect(lyricsLayerTags()).toEqual(['original', 'es'])
  })

  it('follows the language chosen only for lyrics', () => {
    stored.values['site.language.lyrics'] = 'en'
    expect(lyricsLayerTags()).toEqual(['original', 'en'])
    stored.values['site.language.lyrics'] = 'pt-BR'
    expect(lyricsLayerTags()).toEqual(['original', 'pt'])
  })

  it('has only the original when the language is Japanese', () => {
    stored.values['site.language.lyrics'] = 'ja'
    expect(lyricsLayerTags()).toEqual(['original'])
  })
})
