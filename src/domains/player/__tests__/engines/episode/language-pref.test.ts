/**
 * Unit tests for the per-anime language preference.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  readLanguagePref,
  resolvePreferredOption,
  writeLanguagePref,
} from '@player/engines/episode/language-pref'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    },
  })
})

const languages: PlaybackLanguageOption[] = [
  { kind: 'sub', language: 'es', label: 'Español', sources: ['1.a.sub'] },
  { kind: 'dub', language: 'en', label: 'English', sources: ['1.b.dub'] },
]

describe('language preference', () => {
  it('round-trips per anime', () => {
    writeLanguagePref(10, { key: 'dub:en', isSubtitleOff: false })
    expect(readLanguagePref(10)).toEqual({
      key: 'dub:en',
      isSubtitleOff: false,
    })
    expect(readLanguagePref(11)).toBeUndefined()
  })

  it('keeps nothing for a title when the viewer asked not to', () => {
    store.set(
      'anidev:player:prefs',
      JSON.stringify({ controls: { isRemembered: false } })
    )
    writeLanguagePref(10, { key: 'dub:en', isSubtitleOff: false })
    expect(store.has('anidev:player:episode-language:10')).toBe(false)
    store.set(
      'anidev:player:episode-language:11',
      JSON.stringify({ key: 'dub:en', isSubtitleOff: false })
    )
    expect(readLanguagePref(11)).toBeUndefined()
  })

  it('ignores corrupt storage', () => {
    store.set('anidev:player:episode-language:5', '{nope')
    expect(readLanguagePref(5)).toBeUndefined()
  })

  it('resolves to the stored option only when this episode has it', () => {
    expect(
      resolvePreferredOption(languages, { key: 'dub:en', isSubtitleOff: false })
        ?.language
    ).toBe('en')
    expect(
      resolvePreferredOption(languages, {
        key: 'hardsub:es',
        isSubtitleOff: false,
      })
    ).toBeUndefined()
    expect(resolvePreferredOption(languages, undefined)).toBeUndefined()
  })
})
